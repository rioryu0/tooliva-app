package expo.modules.toolivanearby

import android.content.Context
import android.net.ConnectivityManager
import android.net.LinkProperties
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.net.wifi.WifiManager
import android.net.wifi.WifiNetworkSpecifier
import android.os.Build
import java.net.InetSocketAddress
import android.net.Uri
import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import androidx.documentfile.provider.DocumentFile
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.DataInputStream
import java.io.DataOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileNotFoundException
import java.io.FileOutputStream
import java.net.InetAddress
import java.net.ServerSocket
import java.net.Socket
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

/**
 * Phone-to-phone video transfer over Wi-Fi only (same network or the receiver's hotspot).
 * No Bluetooth. The receiver publishes itself on the network (mDNS, type _tooliva._tcp) and listens on a TCP port.
 * The sender finds it by its code and sends the file over a plain socket. Nothing goes through a server.
 * The JavaScript side keeps the same functions and events as before.
 */
class ToolivaNearbyModule : Module() {
    private val serviceType = "_tooliva._tcp."
    private val sockets = ConcurrentHashMap<String, Socket>()
    private val resolved = ConcurrentHashMap<String, Pair<InetAddress, Int>>()
    private val pending = ConcurrentHashMap<String, Socket>()
    private var server: ServerSocket? = null
    private var registration: NsdManager.RegistrationListener? = null
    private var discovery: NsdManager.DiscoveryListener? = null
    private var reservation: WifiManager.LocalOnlyHotspotReservation? = null
    private var networkCallback: ConnectivityManager.NetworkCallback? = null

    private val context: Context
        get() = appContext.reactContext ?: throw IllegalStateException("App is not ready")

    private val wifi: WifiManager
        get() = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager

    private val connectivity: ConnectivityManager
        get() = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager

    private val nsd: NsdManager
        get() = context.getSystemService(Context.NSD_SERVICE) as NsdManager

    override fun definition() = ModuleDefinition {
        Name("ToolivaNearby")

        Events("onEndpointFound", "onEndpointLost", "onInvite", "onConnected", "onDisconnected", "onMeta", "onFileReceived", "onProgress", "onError")

        AsyncFunction("startAdvertising") { name: String, promise: Promise ->
            try {
                val ss = ServerSocket(0)
                server = ss
                val info = NsdServiceInfo().apply {
                    serviceName = name
                    serviceType = this@ToolivaNearbyModule.serviceType
                    port = ss.localPort
                }
                val listener = object : NsdManager.RegistrationListener {
                    override fun onServiceRegistered(i: NsdServiceInfo) {}
                    override fun onRegistrationFailed(i: NsdServiceInfo, code: Int) { sendEvent("onError", mapOf("message" to "Could not start receiving on this Wi-Fi.")) }
                    override fun onServiceUnregistered(i: NsdServiceInfo) {}
                    override fun onUnregistrationFailed(i: NsdServiceInfo, code: Int) {}
                }
                registration = listener
                nsd.registerService(info, NsdManager.PROTOCOL_DNS_SD, listener)
                Thread { acceptLoop(ss) }.start()
                promise.resolve(true)
            } catch (e: Exception) {
                promise.reject("ADVERTISE_FAILED", e.message ?: "Could not start receiving.", e)
            }
        }

        AsyncFunction("startDiscovery") { promise: Promise ->
            try {
                val listener = object : NsdManager.DiscoveryListener {
                    override fun onDiscoveryStarted(type: String) {}
                    override fun onDiscoveryStopped(type: String) {}
                    override fun onStartDiscoveryFailed(type: String, code: Int) { sendEvent("onError", mapOf("message" to "Could not look for phones on this Wi-Fi.")) }
                    override fun onStopDiscoveryFailed(type: String, code: Int) {}
                    override fun onServiceLost(info: NsdServiceInfo) {
                        resolved.remove(info.serviceName)
                        sendEvent("onEndpointLost", mapOf("id" to info.serviceName))
                    }
                    override fun onServiceFound(info: NsdServiceInfo) {
                        nsd.resolveService(info, object : NsdManager.ResolveListener {
                            override fun onResolveFailed(i: NsdServiceInfo, code: Int) {}
                            override fun onServiceResolved(i: NsdServiceInfo) {
                                val host = i.host ?: return
                                resolved[i.serviceName] = Pair(host, i.port)
                                sendEvent("onEndpointFound", mapOf("id" to i.serviceName, "name" to i.serviceName))
                            }
                        })
                    }
                }
                discovery = listener
                nsd.discoverServices(serviceType, NsdManager.PROTOCOL_DNS_SD, listener)
                promise.resolve(true)
            } catch (e: Exception) {
                promise.reject("DISCOVERY_FAILED", e.message ?: "Could not look for phones.", e)
            }
        }

        /**
         * Sender: starts a local hotspot and a listening socket. Resolves with the hotspot name,
         * its password and the port. The sender shows these in its QR code.
         */
        AsyncFunction("startHotspot") { promise: Promise ->
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
                promise.reject("HOTSPOT_UNSUPPORTED", "Sharing needs Android 11 or newer.", null)
                return@AsyncFunction
            }
            try {
                val ss = ServerSocket(0)
                server?.close()
                server = ss
                Thread { acceptLoop(ss) }.start()
                wifi.startLocalOnlyHotspot(object : WifiManager.LocalOnlyHotspotCallback() {
                    override fun onStarted(res: WifiManager.LocalOnlyHotspotReservation) {
                        reservation = res
                        val cfg = res.softApConfiguration
                        val ssid = cfg.wifiSsid?.toString()?.removeSurrounding("\"") ?: ""
                        val password = cfg.passphrase ?: ""
                        promise.resolve(mapOf("ssid" to ssid, "password" to password, "port" to ss.localPort))
                    }

                    override fun onFailed(reason: Int) {
                        promise.reject("HOTSPOT_FAILED", "Could not start the hotspot (code $reason). Turn on Location and try again.", null)
                    }
                }, null)
            } catch (e: SecurityException) {
                promise.reject("HOTSPOT_FAILED", "Allow Location for MusePlay, turn on Location, then try again.", e)
            } catch (e: Exception) {
                promise.reject("HOTSPOT_FAILED", e.message ?: "Could not start the hotspot.", e)
            }
        }

        AsyncFunction("stopHotspot") {
            try { reservation?.close() } catch (_: Exception) {}
            reservation = null
        }

        /**
         * Receiver: joins the sender's hotspot using the name and password from its QR code,
         * connects to the sender, and then receives the video.
         */
        AsyncFunction("joinHotspot") { ssid: String, password: String, port: Int, promise: Promise ->
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                promise.reject("JOIN_UNSUPPORTED", "Sharing needs Android 10 or newer.", null)
                return@AsyncFunction
            }
            try {
                networkCallback?.let { try { connectivity.unregisterNetworkCallback(it) } catch (_: Exception) {} }
                val specifierBuilder = WifiNetworkSpecifier.Builder().setSsid(ssid)
                if (password.isNotEmpty()) specifierBuilder.setWpa2Passphrase(password)
                val request = NetworkRequest.Builder()
                    .addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
                    .removeCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                    .setNetworkSpecifier(specifierBuilder.build())
                    .build()
                var done = false
                val cb = object : ConnectivityManager.NetworkCallback() {
                    override fun onAvailable(network: Network) {
                        if (done) return
                        done = true
                        Thread {
                            try {
                                val lp: LinkProperties? = connectivity.getLinkProperties(network)
                                val gateway = lp?.routes?.mapNotNull { it.gateway }?.firstOrNull()
                                    ?: throw IllegalStateException("Could not find the sender on that hotspot.")
                                val socket = network.socketFactory.createSocket()
                                socket.connect(InetSocketAddress(gateway, port), 15000)
                                sockets[ssid] = socket
                                sendEvent("onConnected", mapOf("id" to ssid))
                                promise.resolve(true)
                                receive(ssid, socket)
                            } catch (e: Exception) {
                                promise.reject("JOIN_FAILED", e.message ?: "The connection did not work. Scan the code again.", e)
                            }
                        }.start()
                    }

                    override fun onUnavailable() {
                        if (done) return
                        done = true
                        promise.reject("JOIN_FAILED", "Could not join the sender's hotspot. Scan the code again.", null)
                    }
                }
                networkCallback = cb
                connectivity.requestNetwork(request, cb, 30000)
            } catch (e: SecurityException) {
                promise.reject("JOIN_FAILED", "Allow Location for MusePlay, then try again.", e)
            } catch (e: Exception) {
                promise.reject("JOIN_FAILED", e.message ?: "Could not join the hotspot.", e)
            }
        }

        AsyncFunction("stopAll") {
            try { registration?.let { nsd.unregisterService(it) } } catch (_: Exception) {}
            try { discovery?.let { nsd.stopServiceDiscovery(it) } } catch (_: Exception) {}
            registration = null
            discovery = null
            try { server?.close() } catch (_: Exception) {}
            server = null
            try { reservation?.close() } catch (_: Exception) {}
            reservation = null
            networkCallback?.let { try { connectivity.unregisterNetworkCallback(it) } catch (_: Exception) {} }
            networkCallback = null
            sockets.values.forEach { try { it.close() } catch (_: Exception) {} }
            pending.values.forEach { try { it.close() } catch (_: Exception) {} }
            sockets.clear()
            pending.clear()
        }

        /** Sender: opens a socket to the receiver found under this id. */
        AsyncFunction("requestConnection") { _: String, endpointId: String, promise: Promise ->
            val target = resolved[endpointId]
            if (target == null) {
                promise.reject("REQUEST_FAILED", "That phone is no longer nearby. Try again.", null)
                return@AsyncFunction
            }
            Thread {
                try {
                    val socket = Socket(target.first, target.second)
                    sockets[endpointId] = socket
                    sendEvent("onConnected", mapOf("id" to endpointId))
                    promise.resolve(true)
                } catch (e: Exception) {
                    sendEvent("onError", mapOf("id" to endpointId, "message" to "The connection did not work. Try again."))
                    promise.reject("REQUEST_FAILED", "The connection did not work. Try again.", e)
                }
            }.start()
        }

        /** Receiver: takes the waiting connection and starts reading the video. */
        AsyncFunction("acceptConnection") { endpointId: String, promise: Promise ->
            val socket = pending.remove(endpointId)
            if (socket == null) {
                promise.reject("ACCEPT_FAILED", "That connection is no longer open.", null)
                return@AsyncFunction
            }
            sockets[endpointId] = socket
            Thread { receive(endpointId, socket) }.start()
            sendEvent("onConnected", mapOf("id" to endpointId))
            promise.resolve(true)
        }

        AsyncFunction("rejectConnection") { endpointId: String, promise: Promise ->
            pending.remove(endpointId)?.let { try { it.close() } catch (_: Exception) {} }
            promise.resolve(false)
        }

        AsyncFunction("disconnect") { endpointId: String ->
            sockets.remove(endpointId)?.let { try { it.close() } catch (_: Exception) {} }
            pending.remove(endpointId)?.let { try { it.close() } catch (_: Exception) {} }
            sendEvent("onDisconnected", mapOf("id" to endpointId))
        }

        /** Sends a small description first (name and size), then the video file itself. */
        AsyncFunction("sendVideo") { endpointId: String, meta: String, path: String, promise: Promise ->
            val socket = sockets[endpointId]
            if (socket == null) {
                promise.reject("SEND_FAILED", "The other phone is not connected.", null)
                return@AsyncFunction
            }
            Thread {
                try {
                    val file = File(path.removePrefix("file://"))
                    if (!file.exists()) throw FileNotFoundException("The video is no longer on this phone.")
                    val out = DataOutputStream(socket.getOutputStream().buffered(1024 * 1024))
                    val metaBytes = meta.toByteArray(Charsets.UTF_8)
                    out.writeInt(metaBytes.size)
                    out.write(metaBytes)
                    out.writeLong(file.length())
                    val total = file.length()
                    var sent = 0L
                    var lastPercent = -1
                    FileInputStream(file).use { input ->
                        val buf = ByteArray(1024 * 1024)
                        while (true) {
                            val n = input.read(buf)
                            if (n <= 0) break
                            out.write(buf, 0, n)
                            sent += n
                            val percent = if (total > 0) (sent * 100 / total).toInt() else 100
                            if (percent != lastPercent) {
                                lastPercent = percent
                                sendEvent("onProgress", mapOf("id" to endpointId, "percent" to percent))
                            }
                        }
                    }
                    out.flush()
                    promise.resolve(true)
                } catch (e: Exception) {
                    promise.reject("SEND_FAILED", e.message ?: "Could not send the video.", e)
                }
            }.start()
        }

        /**
         * Copies a received video into the folder the user picked. Streams the file, so large videos are fine.
         * Returns the URI of the saved file.
         */
        AsyncFunction("saveToFolder") { tempPath: String, treeUri: String, displayName: String, promise: Promise ->
            try {
                val source = File(tempPath)
                val dir = DocumentFile.fromTreeUri(context, Uri.parse(treeUri))
                    ?: throw IllegalStateException("The folder is no longer available. Choose it again in Settings.")
                val dot = displayName.lastIndexOf('.')
                val base = if (dot > 0) displayName.substring(0, dot) else displayName
                val ext = if (dot > 0) displayName.substring(dot + 1).lowercase() else ""
                val target = dir.createFile(mimeFor(ext), base)
                    ?: throw IllegalStateException("Could not create the file in that folder.")
                context.contentResolver.openOutputStream(target.uri)!!.use { out ->
                    FileInputStream(source).use { input -> input.copyTo(out, 1024 * 1024) }
                }
                source.delete()
                promise.resolve(target.uri.toString())
            } catch (e: Exception) {
                promise.reject("SAVE_FAILED", e.message ?: "Could not save the video.", e)
            }
        }
    }

    /** Receiver: waits for senders. Each one becomes a pending connection the user can accept. */
    private fun acceptLoop(ss: ServerSocket) {
        while (!ss.isClosed) {
            try {
                val socket = ss.accept()
                val id = UUID.randomUUID().toString()
                // The receiver connected to us through our hotspot. Keep the socket so the video can be sent over it.
                sockets[id] = socket
                sendEvent("onConnected", mapOf("id" to id))
            } catch (_: Exception) {
                return
            }
        }
    }

    /** Receiver: reads the description, then writes the file to a temp file and reports progress. */
    private fun receive(endpointId: String, socket: Socket) {
        try {
            val input = DataInputStream(socket.getInputStream().buffered(1024 * 1024))
            val metaLen = input.readInt()
            val metaBytes = ByteArray(metaLen)
            input.readFully(metaBytes)
            sendEvent("onMeta", mapOf("id" to endpointId, "meta" to String(metaBytes, Charsets.UTF_8)))

            val size = input.readLong()
            val dest = File(context.cacheDir, "incoming-${UUID.randomUUID()}.mp4")
            var got = 0L
            var lastPercent = -1
            FileOutputStream(dest).use { out ->
                val buf = ByteArray(1024 * 1024)
                while (got < size) {
                    val n = input.read(buf, 0, minOf(buf.size.toLong(), size - got).toInt())
                    if (n <= 0) break
                    out.write(buf, 0, n)
                    got += n
                    val percent = if (size > 0) (got * 100 / size).toInt() else 100
                    if (percent != lastPercent) {
                        lastPercent = percent
                        sendEvent("onProgress", mapOf("id" to endpointId, "percent" to percent))
                    }
                }
            }
            if (got < size) throw IllegalStateException("The transfer stopped before the video was complete.")
            sendEvent("onFileReceived", mapOf("id" to endpointId, "path" to dest.absolutePath))
        } catch (e: Exception) {
            sendEvent("onError", mapOf("id" to endpointId, "message" to (e.message ?: "The transfer stopped.")))
        } finally {
            sockets.remove(endpointId)
            try { socket.close() } catch (_: Exception) {}
        }
    }

    private fun mimeFor(ext: String): String = when (ext) {
        "mp4", "m4v" -> "video/mp4"
        "mkv" -> "video/x-matroska"
        "mov" -> "video/quicktime"
        "webm" -> "video/webm"
        "3gp" -> "video/3gpp"
        "avi" -> "video/x-msvideo"
        "wmv" -> "video/x-ms-wmv"
        "flv" -> "video/x-flv"
        "ts" -> "video/mp2t"
        else -> "video/*"
    }
}
