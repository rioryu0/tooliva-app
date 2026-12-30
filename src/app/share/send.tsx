import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../../components/Text';

import { Stack, router, useLocalSearchParams } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { ToolivaNearby } from '../../../modules/tooliva-nearby/src';
import { askNearbyPermissions, encodeMeta, isVideoName } from '../../lib/share';
import { colors } from '../../lib/theme';
import { SITE_URL } from '../../lib/config';
import { openExternal } from '../../lib/open';
import { buildJoinLink, makePairCode } from '../../lib/pair';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenHeader } from '../../components/ScreenHeader';

/**
 * Sends one video from this phone. This phone starts a hotspot and shows a QR code with its details.
 * The receiver scans the code, joins the hotspot, and the video goes directly between the two phones.
 */
export default function Send() {
  const { path, name, size } = useLocalSearchParams<{ path: string; name: string; size?: string }>();
  const [code] = useState(() => makePairCode());
  const [qr, setQr] = useState<string | null>(null);
  const [status, setStatus] = useState('Getting ready…');
  const [percent, setPercent] = useState<number | null>(null);
  const target = useRef<string | null>(null);

  useEffect(() => {
    if (!name || !isVideoName(name)) {
      setStatus('Only video files can be sent.');
      return;
    }
    const subs = [
      // The receiver joined our hotspot. Only the first phone that joins gets the video.
      ToolivaNearby.on('onConnected', (p) => {
        if (target.current || !path) return;
        target.current = p.id;
        setStatus('Receiver connected. Sending…');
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
      if (!ok) { setStatus('Sharing needs Location permission. Allow it to continue.'); return; }
      try {
        const hs = await ToolivaNearby.startHotspot();
        setQr(buildJoinLink({ code, ssid: hs.ssid, password: hs.password, port: hs.port }));
        setStatus('Show this code to the receiver. Waiting…');
      } catch (e) {
        setStatus(e instanceof Error ? e.message : 'Could not start the hotspot.');
      }
    })();

    return () => {
      subs.forEach((s) => s.remove());
      ToolivaNearby.stopHotspot().catch(() => {});
      ToolivaNearby.stopAll().catch(() => {});
    };
  }, [name, path, size, code]);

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

        <View style={styles.qrCard}>
          <Text style={styles.muted}>On the receiving phone, tap Scan sender's QR, then point the camera at this code.</Text>
          {qr ? (
            <View style={styles.qrBox}>
              <QRCode value={qr} size={190} color="#101215" backgroundColor="#ffffff" />
            </View>
          ) : null}
          <Text style={styles.code}>{code}</Text>
          <View style={styles.waitRow}>
            <MaterialIcons name="wifi" size={18} color={colors.accent} />
            <Text style={styles.muted}>This phone starts its own hotspot. The receiver joins it when it scans the code. No Bluetooth is used.</Text>
          </View>
        </View>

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
  qrCard: { borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)', padding: 20, gap: 12, alignItems: 'center' },
  qrBox: { backgroundColor: '#ffffff', padding: 12, borderRadius: 16 },
  code: { color: colors.accent, fontSize: 22, fontWeight: '800', letterSpacing: 4 },
  waitRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pillGhost: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, paddingVertical: 14, backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: 'rgba(44,49,58,0.9)' },
  pillGhostText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  noteText: { color: colors.muted, fontSize: 13, flex: 1 },
  close: { alignItems: 'center', paddingVertical: 14, marginTop: 4 },
  closeText: { color: colors.muted, fontSize: 15, fontWeight: '600' },
});
