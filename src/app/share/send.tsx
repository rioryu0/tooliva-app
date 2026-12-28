import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, FlatList } from 'react-native';
import { Text } from '../../components/Text';

import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ToolivaNearby } from '../../../modules/tooliva-nearby/src';
import { askNearbyPermissions, encodeMeta, isVideoName } from '../../lib/share';
import { colors } from '../../lib/theme';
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
    <View style={ui.page}>
      <Stack.Screen options={{ title: 'Connect Device', headerShown: false }} />
      <ScreenHeader title="Connect Device" />
      <View style={{ paddingHorizontal: 16, gap: 16 }}>
        <View style={[ui.card, { padding: 16, gap: 6 }]}>
          <Text style={ui.label}>Sending</Text>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '600' }} numberOfLines={2}>{name}</Text>
          <Text style={ui.muted}>{percent !== null ? `${percent}% sent` : status}</Text>
        </View>

        <Pressable onPress={scanReceiver} accessibilityRole="button" style={ui.primaryWrap}>
          <View style={[ui.primary, { flexDirection: 'row', gap: 8 }]}>
            <MaterialIcons name="qr-code-scanner" size={20} color={colors.onAccent} />
            <Text style={ui.primaryText}>Scan receiver's QR</Text>
          </View>
        </Pressable>
        <Text style={ui.section}>Phones nearby</Text>
        <FlatList
          data={peers}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ gap: 10, paddingBottom: 120 }}
          ListEmptyComponent={<Text style={[ui.muted, { textAlign: 'center', marginTop: 24 }]}>Waiting for receiver. Ask the other person to open Transfer, then tap Receive a video.</Text>}
          renderItem={({ item }) => (
            <Pressable onPress={() => choose(item)} accessibilityRole="button" style={[ui.card, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 }]}>
              <Text style={{ color: colors.text, fontSize: 17 }}>{item.name}</Text>
              <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 15 }}>Send here</Text>
            </Pressable>
          )}
        />
      </View>
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 32 }}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" style={[ui.card, { alignItems: 'center', paddingVertical: 16 }]}>
          <Text style={{ color: colors.text, fontWeight: '600', fontSize: 17 }}>Close</Text>
        </Pressable>
      </View>
    </View>
  );
}

