import { SafeAreaView } from 'react-native-safe-area-context';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, FlatList } from 'react-native';
import { Text } from '../../components/Text';

import { Stack, router, useFocusEffect } from 'expo-router';
import { ToolivaNearby } from '../../../modules/tooliva-nearby/src';
import { askNearbyPermissions, decodeMeta, isVideoName, type ShareMeta } from '../../lib/share';
import { getReceiveDir, pickReceiveDir, folderName } from '../../lib/received';
import { colors } from '../../lib/theme';
import { advertiseName, takeScannedPairCode } from '../../lib/pair';
import { MaterialIcons } from '@expo/vector-icons';

type Saved = { key: string; name: string };

/**
 * Receives videos sent by a phone nearby. This phone scans the QR code shown on the sending phone.
 * Only video files are accepted, and each one is saved to the folder you chose.
 */
export default function Receive() {
  const [status, setStatus] = useState('Getting ready…');
  const [folder, setFolder] = useState<string | null>(null);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [progress, setProgress] = useState<{ name: string; percent: number } | null>(null);
  const [sendCode, setSendCode] = useState<string | null>(null);
  const metas = useRef<Record<string, ShareMeta>>({});
  const files = useRef<Record<string, string>>({});
  const folderRef = useRef<string | null>(null);
  const target = useRef<string | null>(null);

  // Saves a file once both its description and its data have arrived, in either order.
  async function trySave(id: string) {
    const meta = metas.current[id];
    const path = files.current[id];
    if (!meta || !path || !folderRef.current) return;
    delete metas.current[id];
    delete files.current[id];
    setStatus(`Saving ${meta.name}…`);
    try {
      await ToolivaNearby.saveToFolder(path, folderRef.current, meta.name);
      setSaved((list) => [{ key: `${id}-${Date.now()}`, name: meta.name }, ...list]);
      setStatus('Saved. You can keep this screen open for more.');
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Could not save the video.');
    } finally {
      setProgress(null);
    }
  }

  // Picks up a code scanned on the scan screen.
  useFocusEffect(useCallback(() => {
    const code = takeScannedPairCode();
    if (code) {
      target.current = null;
      setSendCode(code);
      setStatus('Looking for the sender with that code…');
    }
  }, []));

  // Set up the folder, and the save-related events.
  useEffect(() => {
    let alive = true;
    const subs = [
      ToolivaNearby.on('onConnected', () => setStatus('Connected. Waiting for the video…')),
      ToolivaNearby.on('onMeta', (p) => {
        const meta = decodeMeta(p.meta);
        // Refuse anything that is not a video, before any data is saved.
        if (!meta || !isVideoName(meta.name)) {
          setStatus('That file is not a video, so it was refused.');
          ToolivaNearby.disconnect(p.id).catch(() => {});
          return;
        }
        metas.current[p.id] = meta;
        setProgress({ name: meta.name, percent: 0 });
        trySave(p.id);
      }),
      ToolivaNearby.on('onFileReceived', (p) => {
        files.current[p.id] = p.path;
        trySave(p.id);
      }),
      ToolivaNearby.on('onProgress', (p) => setProgress((cur) => (cur ? { ...cur, percent: p.percent } : cur))),
      ToolivaNearby.on('onError', (e) => setStatus(e.message)),
    ];

    (async () => {
      let dir = await getReceiveDir();
      if (!dir) {
        dir = await pickReceiveDir();
        if (!dir) { if (alive) setStatus('Choose a folder to save videos to, then open Receive again.'); return; }
      }
      if (!alive) return;
      folderRef.current = dir;
      setFolder(dir);
      if (alive) setStatus('Tap Scan sender\'s QR, then point the camera at the code on the sending phone.');
    })();

    return () => {
      alive = false;
      subs.forEach((s) => s.remove());
      ToolivaNearby.stopAll().catch(() => {});
    };
  }, []);

  // Once a code is scanned, find the sender that advertises it, and connect to it.
  useEffect(() => {
    if (!sendCode) return;
    const expectedName = advertiseName(sendCode);
    let alive = true;
    const subs = [
      ToolivaNearby.on('onEndpointFound', (p) => {
        if (p.name !== expectedName || target.current) return;
        target.current = p.id;
        setStatus('Sender found. Connecting…');
        ToolivaNearby.requestConnection('Tooliva', p.id).catch((e: Error) => setStatus(e.message));
      }),
      // The sender accepts too. Here we accept only the phone we are connecting to.
      ToolivaNearby.on('onInvite', (p) => {
        if (p.id !== target.current) {
          ToolivaNearby.rejectConnection(p.id).catch(() => {});
          return;
        }
        ToolivaNearby.acceptConnection(p.id).catch(() => setStatus('Could not accept.'));
      }),
    ];
    (async () => {
      const ok = await askNearbyPermissions();
      if (!ok) { if (alive) setStatus('Nearby sharing needs permission. Allow it to continue.'); return; }
      await ToolivaNearby.startDiscovery().catch((e: Error) => alive && setStatus(e.message));
    })();
    return () => {
      alive = false;
      subs.forEach((s) => s.remove());
    };
  }, [sendCode]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
    <View style={styles.wrap}>
      <Stack.Screen options={{ title: 'Receive videos' }} />
      <Text style={styles.status}>{status}</Text>
      {folder && <Text style={styles.folder}>Saving to: {folderName(folder)}</Text>}
      <Pressable onPress={() => router.push('/share/scan')} accessibilityRole="button" style={styles.scanBtn}>
        <MaterialIcons name="qr-code-scanner" size={18} color={colors.onAccent} />
        <Text style={styles.scanText}>Scan sender's QR</Text>
      </Pressable>
      {progress && <Text style={styles.status}>{progress.name} · {progress.percent}%</Text>}
      <FlatList
        data={saved}
        keyExtractor={(s) => s.key}
        ListEmptyComponent={<Text style={styles.muted}>Videos you receive appear here.</Text>}
        renderItem={({ item }) => <Text style={styles.item}>✓ {item.name}</Text>}
      />
      <Pressable style={styles.done} onPress={() => router.back()} accessibilityRole="button">
        <Text style={styles.doneText}>Close</Text>
      </Pressable>
    </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, padding: 16, gap: 12 },
  status: { color: colors.text, fontSize: 15 },
  folder: { color: colors.muted, fontSize: 13 },
  muted: { color: colors.muted, textAlign: 'center', marginTop: 24 },
  item: { color: colors.text, fontSize: 15, paddingVertical: 8 },
  scanBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, paddingVertical: 14, backgroundColor: colors.accent },
  scanText: { color: colors.onAccent, fontSize: 16, fontWeight: '700' },
  done: { backgroundColor: colors.card, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  doneText: { color: colors.text, fontWeight: '600' },
});
