import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../../components/Text';

import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ToolivaNearby } from '../../../modules/tooliva-nearby/src';
import { askNearbyPermissions, encodeMeta, isVideoName } from '../../lib/share';
import { colors } from '../../lib/theme';
import { SITE_URL } from '../../lib/config';
import { openExternal } from '../../lib/open';
import { advertiseName, takeScannedPairCode } from '../../lib/pair';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenHeader, ui } from '../../components/ScreenHeader';

type Peer = { id: string; name: string };

/** Sends one video from this phone to a phone nearby. The file goes directly between the two phones. */
export default function Send() {
  const { path, name, size } = useLocalSearchParams<{ path: string; name: string; size?: string }>();
  const [peers, setPeers] = useState<Peer[]>([]);
  const [status, setStatus] = useState('Looking for phones nearby…');
  const [percent, setPercent] = useState<number | null>(null);
  const target = useRef<string | null>(null);
  const pairCode = useRef<string | null>(null);
  const [paired, setPaired] = useState(false);

  useEffect(() => {
    if (!name || !isVideoName(name)) {
      setStatus('Only video files can be sent.');
      return;
    }
    const subs = [
      ToolivaNearby.on('onEndpointFound', (p) => {
        setPeers((list) => (list.some((x) => x.id === p.id) ? list : [...list, p]));
        // A phone whose QR was scanned connects straight away, without a list.
        if (pairCode.current && p.name === advertiseName(pairCode.current) && target.current !== p.id) {
          pairCode.current = null;
          setPaired(true);
          choose(p);
        }
      }),
      ToolivaNearby.on('onEndpointLost', (p) => setPeers((list) => list.filter((x) => x.id !== p.id))),
      // The sender accepts the connection too, once the receiver has.
      ToolivaNearby.on('onInvite', (p) => {
        if (p.id === target.current) ToolivaNearby.acceptConnection(p.id).catch(() => setStatus('Could not connect.'));
      }),
      ToolivaNearby.on('onConnected', (p) => {
        if (p.id !== target.current || !path) return;
        setStatus('Sending…');
        ToolivaNearby.sendVideo(p.id, encodeMeta({ name, size: size ? Number(size) : null }), path)
          .then(() => setStatus('Sending. Keep both phones open until it finishes.'))
          .catch((e: Error) => setStatus(e.message ?? 'Could not send the video.'));
      }),
      ToolivaNearby.on('onProgress', (p) => {
        if (p.id !== target.current) return;
        setPercent(p.percent);
        if (p.percent >= 100) setStatus('Sent.');
      }),
      ToolivaNearby.on('onDisconnected', (p) => {
        if (p.id === target.current) setStatus((s) => (s === 'Sent.' ? s : 'The other phone disconnected.'));
      }),
      ToolivaNearby.on('onError', (e) => setStatus(e.message)),
    ];

    (async () => {
      const ok = await askNearbyPermissions();
      if (!ok) { setStatus('Nearby sharing needs permission. Allow it to continue.'); return; }
      await ToolivaNearby.startDiscovery().catch((e: Error) => setStatus(e.message));
    })();

    return () => {
      subs.forEach((s) => s.remove());
      ToolivaNearby.stopAll().catch(() => {});
    };
  }, [name, path, size]);

  // Picks up a code scanned on the scan screen.
  useFocusEffect(useCallback(() => {
    const code = takeScannedPairCode();
    if (code) { pairCode.current = code; setPaired(true); setStatus('Looking for the phone with that code…'); }
  }, []));

  function scanReceiver() {
    router.push('/share/scan');
  }

  function choose(p: Peer) {
    target.current = p.id;
    setStatus(`Connecting to ${p.name}…`);
    ToolivaNearby.requestConnection('Tooliva', p.id).catch((e: Error) => setStatus(e.message));
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <Stack.Screen options={{ title: 'Connect Device', headerShown: false }} />
      <ScreenHeader title="Connect Device" />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.card}>
          <Text style={styles.label}>Sending</Text>
          <Text style={styles.fileName} numberOfLines={2}>{name}</Text>
          <Text style={styles.muted}>{percent !== null ? `${percent}% sent` : status}</Text>
        </View>

        <View style={styles.waitCard}>
          <View style={styles.waitIcon}>
            <MaterialIcons name="wifi" size={22} color={colors.accent} />
          </View>
          <Text style={styles.waitTitle}>Waiting for receiver</Text>
          <Text style={styles.muted}>Both phones need to be on the same Wi-Fi, or the receiver can share its hotspot. Bluetooth is not used.</Text>
        </View>

        <Pressable onPress={scanReceiver} accessibilityRole="button" style={styles.pillPrimary}>
          <MaterialIcons name="qr-code-scanner" size={18} color={colors.onAccent} />
          <Text style={styles.pillPrimaryText}>Scan receiver's QR</Text>
        </Pressable>

        <Text style={styles.section}>Phones nearby</Text>
        {peers.length === 0 && (
          <Text style={[styles.muted, { textAlign: 'center', marginTop: 8 }]}>Ask the other person to open Transfer, then tap Receive.</Text>
        )}
        {peers.map((p) => (
          <Pressable key={p.id} onPress={() => choose(p)} accessibilityRole="button" style={styles.peer}>
            <Text style={styles.peerName}>{p.name}</Text>
            <Text style={styles.peerAction}>Send here</Text>
          </Pressable>
        ))}

        <View style={styles.note}>
          <MaterialIcons name="system-update" size={18} color={colors.muted} />
          <Text style={styles.noteText}>Receiver doesn't have MusePlay? Get the app from the website.</Text>
        </View>
        <Pressable onPress={() => openExternal(`${SITE_URL}/downloads`)} accessibilityRole="button" style={styles.pillGhost}>
          <MaterialIcons name="qr-code-2" size={18} color={colors.text} />
          <Text style={styles.pillGhostText}>Share APK via QR code</Text>
        </Pressable>
        <Pressable onPress={() => openExternal(`${SITE_URL}/downloads`)} accessibilityRole="button" style={styles.pillGhost}>
          <MaterialIcons name="link" size={18} color={colors.text} />
          <Text style={styles.pillGhostText}>Share APK via link</Text>
        </Pressable>

        <Pressable onPress={() => router.back()} accessibilityRole="button" style={styles.close}>
          <Text style={styles.closeText}>Close</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32, gap: 14 },
  card: { borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)', padding: 18, gap: 6 },
  label: { color: colors.accent, fontSize: 12, fontWeight: '600', letterSpacing: 0.6, textTransform: 'uppercase' },
  fileName: { color: colors.text, fontSize: 18, fontWeight: '600' },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  waitCard: { borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)', padding: 20, gap: 8, alignItems: 'center' },
  waitIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardHighest, marginBottom: 4 },
  waitTitle: { color: colors.text, fontSize: 17, fontWeight: '600' },
  pillPrimary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, paddingVertical: 14, backgroundColor: colors.accent },
  pillPrimaryText: { color: colors.onAccent, fontSize: 16, fontWeight: '700' },
  pillGhost: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, paddingVertical: 14, backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: 'rgba(44,49,58,0.9)' },
  pillGhostText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  section: { color: colors.text, fontSize: 18, fontWeight: '600', marginTop: 4 },
  peer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)', padding: 16 },
  peerName: { color: colors.text, fontSize: 16 },
  peerAction: { color: colors.accent, fontSize: 14, fontWeight: '700' },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  noteText: { color: colors.muted, fontSize: 13, flex: 1 },
  close: { alignItems: 'center', paddingVertical: 14, marginTop: 4 },
  closeText: { color: colors.muted, fontSize: 15, fontWeight: '600' },
});

