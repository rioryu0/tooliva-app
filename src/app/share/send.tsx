import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, FlatList } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { ToolivaNearby } from '../../../modules/tooliva-nearby/src';
import { askNearbyPermissions, encodeMeta, isVideoName } from '../../lib/share';
import { colors } from '../../lib/theme';

type Peer = { id: string; name: string };

/** Sends one video from this phone to a phone nearby. The file goes directly between the two phones. */
export default function Send() {
  const { path, name, size } = useLocalSearchParams<{ path: string; name: string; size?: string }>();
  const [peers, setPeers] = useState<Peer[]>([]);
  const [status, setStatus] = useState('Looking for phones nearby…');
  const [percent, setPercent] = useState<number | null>(null);
  const target = useRef<string | null>(null);

  useEffect(() => {
    if (!name || !isVideoName(name)) {
      setStatus('Only video files can be sent.');
      return;
    }
    const subs = [
      ToolivaNearby.on('onEndpointFound', (p) => setPeers((list) => (list.some((x) => x.id === p.id) ? list : [...list, p]))),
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

  function choose(p: Peer) {
    target.current = p.id;
    setStatus(`Connecting to ${p.name}…`);
    ToolivaNearby.requestConnection('Tooliva', p.id).catch((e: Error) => setStatus(e.message));
  }

  return (
    <View style={styles.wrap}>
      <Stack.Screen options={{ title: 'Send a video' }} />
      <Text style={styles.file} numberOfLines={2}>{name}</Text>
      <Text style={styles.status}>{status}</Text>
      {percent !== null && <Text style={styles.status}>{percent}%</Text>}

      <FlatList
        data={peers}
        keyExtractor={(p) => p.id}
        ListEmptyComponent={<Text style={styles.muted}>Ask the other person to open Downloads, then tap Receive.</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.peer} onPress={() => choose(item)} accessibilityRole="button">
            <Text style={styles.peerName}>{item.name}</Text>
            <Text style={styles.peerAction}>Send here</Text>
          </Pressable>
        )}
      />
      <Pressable style={styles.done} onPress={() => router.back()} accessibilityRole="button">
        <Text style={styles.doneText}>Close</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, padding: 16, gap: 12 },
  file: { color: colors.text, fontSize: 18, fontWeight: '700' },
  status: { color: colors.muted, fontSize: 14 },
  muted: { color: colors.muted, textAlign: 'center', marginTop: 24 },
  peer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.card, borderRadius: 12, padding: 16, marginTop: 8 },
  peerName: { color: colors.text, fontSize: 16 },
  peerAction: { color: colors.accent, fontWeight: '700' },
  done: { backgroundColor: colors.card, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  doneText: { color: colors.text, fontWeight: '600' },
});
