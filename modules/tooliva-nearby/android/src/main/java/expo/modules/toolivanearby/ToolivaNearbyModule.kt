package expo.modules.toolivanearby

import android.content.Context
import android.net.Uri
import androidx.documentfile.provider.DocumentFile
import com.google.android.gms.nearby.Nearby
import com.google.android.gms.nearby.connection.AdvertisingOptions
import com.google.android.gms.nearby.connection.ConnectionInfo
import com.google.android.gms.nearby.connection.ConnectionLifecycleCallback
import com.google.android.gms.nearby.connection.ConnectionResolution
import com.google.android.gms.nearby.connection.ConnectionsClient
import com.google.android.gms.nearby.connection.DiscoveredEndpointInfo
import com.google.android.gms.nearby.connection.DiscoveryOptions
import com.google.android.gms.nearby.connection.EndpointDiscoveryCallback
import com.google.android.gms.nearby.connection.Payload
import com.google.android.gms.nearby.connection.PayloadCallback
import com.google.android.gms.nearby.connection.PayloadTransferUpdate
import com.google.android.gms.nearby.connection.Strategy
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileInputStream
import java.io.FileNotFoundException

/**
 * Phone-to-phone transfer of video files over Google Nearby Connections.
 * Files go straight from one phone to the other. Nothing is uploaded and no copy is kept on a server.
 * Only video files are allowed: the JS side checks the name, and the receiver checks it again before saving.
 */
class ToolivaNearbyModule : Module() {
    private val serviceId = "com.tooliva.app.share"
    private val strategy = Strategy.P2P_POINT_TO_POINT
    private var advertising = false
    private var discovering = false

    private val context: Context
        get() = appContext.reactContext ?: throw IllegalStateException("App is not ready")

    private val client: ConnectionsClient
        get() = Nearby.getConnectionsClient(context)

    private val lifecycle = object : ConnectionLifecycleCallback() {
        override fun onConnectionInitiated(endpointId: String, info: ConnectionInfo) {
            sendEvent("onInvite", mapOf("id" to endpointId, "name" to info.endpointName))
        }

        override fun onConnectionResult(endpointId: String, resolution: ConnectionResolution) {
            if (resolution.status.isSuccess) {
                sendEvent("onConnected", mapOf("id" to endpointId))
            } else {
                sendEvent("onError", mapOf("id" to endpointId, "message" to "The connection did not work. Try again."))
            }
        }

        override fun onDisconnected(endpointId: String) {
            sendEvent("onDisconnected", mapOf("id" to endpointId))
        }
    }

    private val discovery = object : EndpointDiscoveryCallback() {
        override fun onEndpointFound(endpointId: String, info: DiscoveredEndpointInfo) {
            sendEvent("onEndpointFound", mapOf("id" to endpointId, "name" to info.endpointName))
        }

        override fun onEndpointLost(endpointId: String) {
            sendEvent("onEndpointLost", mapOf("id" to endpointId))
        }
    }

    private val payloads = object : PayloadCallback() {
        override fun onPayloadReceived(endpointId: String, payload: Payload) {
            when (payload.type) {
                Payload.Type.BYTES -> {
                    val bytes = payload.asBytes() ?: return
                    sendEvent("onMeta", mapOf("id" to endpointId, "meta" to String(bytes, Charsets.UTF_8)))
                }
                Payload.Type.FILE -> {
                    val file = payload.asFile()?.asJavaFile() ?: return
                    sendEvent("onFileReceived", mapOf("id" to endpointId, "path" to file.absolutePath))
                }
                else -> {}
            }
        }

        override fun onPayloadTransferUpdate(endpointId: String, update: PayloadTransferUpdate) {
            if (update.totalBytes <= 0) return
            val percent = (update.bytesTransferred * 100 / update.totalBytes).toInt()
            sendEvent("onProgress", mapOf("id" to endpointId, "percent" to percent))
        }
    }

    override fun definition() = ModuleDefinition {
        Name("ToolivaNearby")

        Events("onEndpointFound", "onEndpointLost", "onInvite", "onConnected", "onDisconnected", "onMeta", "onFileReceived", "onProgress", "onError")

        AsyncFunction("startAdvertising") { name: String, promise: Promise ->
            client.startAdvertising(name, serviceId, lifecycle, AdvertisingOptions.Builder().setStrategy(strategy).build())
                .addOnSuccessListener { advertising = true; promise.resolve(true) }
                .addOnFailureListener { promise.reject("ADVERTISE_FAILED", it.message ?: "Could not start receiving.", it) }
        }

        AsyncFunction("startDiscovery") { promise: Promise ->
            client.startDiscovery(serviceId, discovery, DiscoveryOptions.Builder().setStrategy(strategy).build())
                .addOnSuccessListener { discovering = true; promise.resolve(true) }
                .addOnFailureListener { promise.reject("DISCOVERY_FAILED", it.message ?: "Could not look for phones.", it) }
        }

        AsyncFunction("stopAll") {
            if (advertising) client.stopAdvertising()
            if (discovering) client.stopDiscovery()
            client.stopAllEndpoints()
            advertising = false
            discovering = false
        }

        AsyncFunction("requestConnection") { name: String, endpointId: String, promise: Promise ->
            client.requestConnection(name, endpointId, lifecycle)
                .addOnSuccessListener { promise.resolve(true) }
                .addOnFailureListener { promise.reject("REQUEST_FAILED", it.message ?: "Could not connect.", it) }
        }

        AsyncFunction("acceptConnection") { endpointId: String, promise: Promise ->
            client.acceptConnection(endpointId, payloads)
                .addOnSuccessListener { promise.resolve(true) }
                .addOnFailureListener { promise.reject("ACCEPT_FAILED", it.message ?: "Could not accept.", it) }
        }

        AsyncFunction("rejectConnection") { endpointId: String, promise: Promise ->
            client.rejectConnection(endpointId)
                .addOnSuccessListener { promise.resolve(true) }
                .addOnFailureListener { promise.resolve(false) }
        }

        AsyncFunction("disconnect") { endpointId: String ->
            client.disconnectFromEndpoint(endpointId)
        }

        /** Sends a small description first (name and size), then the video file itself. */
        AsyncFunction("sendVideo") { endpointId: String, meta: String, path: String, promise: Promise ->
            try {
                val file = File(path.removePrefix("file://"))
                if (!file.exists()) throw FileNotFoundException("The video is no longer on this phone.")
                client.sendPayload(endpointId, Payload.fromBytes(meta.toByteArray(Charsets.UTF_8)))
                client.sendPayload(endpointId, Payload.fromFile(file))
                promise.resolve(true)
            } catch (e: Exception) {
                promise.reject("SEND_FAILED", e.message ?: "Could not send the video.", e)
            }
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
                val mime = mimeFor(ext)
                val target = dir.createFile(mime, base)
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
