import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { Text } from '../../components/Text';
import { ScreenHeader } from '../../components/ScreenHeader';
import { askVideoPermission, checkVideoPermission, listFolderVideos, listLocalVideos } from '../../lib/local';
import { formatSize, type LocalVideo } from '../../lib/format';
import { colors } from '../../lib/theme';

type Tab = 'MusePlay' | 'Local files' | 'Received';
const TABS: Tab[] = ['MusePlay', 'Local files', 'Received'];

/** Stitch Transfer: three tabs, a list of videos with a check to select, and Send and Receive pills at the bottom. Wi-Fi only. */
export default function Transfer() {
  const [tab, setTab] = useState<Tab>('MusePlay');
  const [items, setItems] = useState<LocalVideo[] | null>(null);
  const [needsPermission, setNeedsPermission] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setItems(null);
    setNeedsPermission(false);
    setPicked(null);
    (async () => {
      if (tab === 'Local files') {
        if ((await checkVideoPermission()) !== 'granted') {
          if (live) { setNeedsPermission(true); setItems([]); }
          return;
        }
        const all = await listLocalVideos();
        if (live) setItems(all);
        return;
      }
      const folder = await listFolderVideos();
      // Received files land in the folder the user picked, so the newest ones come first.
      const sorted = tab === 'Received' ? [...folder].sort((a, b) => b.creationTime - a.creationTime) : folder;
      if (live) setItems(sorted);
    })();
    return () => { live = false; };
  }, [tab]);

  async function allowVideos() {
    if ((await askVideoPermission()) === 'granted') {
      setNeedsPermission(false);
      setItems(await listLocalVideos());
    }
  }

  const chosen = items?.find((v) => v.id === picked) ?? null;

  function send() {
    if (!chosen) return;
    router.push({ pathname: '/share/send', params: { path: chosen.uri, name: chosen.filename, size: chosen.size != null ? String(chosen.size) : '' } });
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScreenHeader
        title="Transfer"
        right={
          <Pressable
            onPress={() => Alert.alert('Transfer', 'Both phones must be on the same Wi-Fi, or the receiving phone can share its hotspot. Only video files can be sent.')}
            accessibilityRole="button"
            accessibilityLabel="Help"
            style={styles.round}
          >
            <MaterialIcons name="help-outline" size={20} color={colors.text} />
          </Pressable>
        }
      />

      <View style={styles.tabs}>
        {TABS.map((t) => {
          const on = tab === t;
          return (
            <Pressable key={t} onPress={() => setTab(t)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[styles.tab, on && styles.tabOn]}>
              <Text style={[styles.tabText, on && styles.tabTextOn]}>{t}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {items === null && <Text style={styles.muted}>Loading…</Text>}
        {needsPermission && (
          <Pressable onPress={allowVideos} accessibilityRole="button" style={styles.card}>
            <Text style={styles.cardTitle}>Allow access to your videos</Text>
            <Text style={styles.muted}>MusePlay needs this to list the videos on your phone. Tap to allow.</Text>
          </Pressable>
        )}
        {items !== null && items.length === 0 && !needsPermission && (
          <Text style={styles.muted}>{tab === 'Received' ? 'Videos you receive appear here.' : 'No videos yet.'}</Text>
        )}
        {(items ?? []).slice(0, 100).map((v) => {
          const on = picked === v.id;
          return (
            <Pressable
              key={v.id}
              onPress={() => setPicked(on ? null : v.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={v.filename}
              style={[styles.row, on && styles.rowOn]}
            >
              <View style={styles.rowBody}>
                <Text style={styles.rowName} numberOfLines={1}>{v.filename}</Text>
                <Text style={styles.rowMeta}>1 file · {formatSize(v.size)}</Text>
              </View>
              <View style={[styles.check, on && styles.checkOn]}>
                {on ? <MaterialIcons name="check" size={16} color={colors.onAccent} /> : null}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.bottom}>
        <Pressable onPress={send} disabled={!chosen} accessibilityRole="button" style={[styles.pillPrimary, !chosen && { opacity: 0.45 }]}>
          <MaterialIcons name="send" size={18} color={colors.onAccent} />
          <Text style={styles.pillPrimaryText}>Send</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/share/receive')} accessibilityRole="button" style={styles.pillGhost}>
          <MaterialIcons name="download" size={18} color={colors.text} />
          <Text style={styles.pillGhostText}>Receive</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  round: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)' },
  tabs: { flexDirection: 'row', marginHorizontal: 16, marginTop: 4, borderBottomWidth: 1, borderBottomColor: colors.line, gap: 18 },
  tab: { paddingBottom: 10, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: colors.accent },
  tabText: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  tabTextOn: { color: colors.accent },
  list: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, gap: 10 },
  card: { borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)', padding: 16, gap: 6 },
  cardTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)' },
  rowOn: { borderColor: colors.accent },
  rowBody: { flex: 1, minWidth: 0, gap: 4 },
  rowName: { color: colors.text, fontSize: 15, fontWeight: '600' },
  rowMeta: { color: colors.muted, fontSize: 12 },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: 'rgba(138,143,152,0.6)', alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  bottom: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 24 },
  pillPrimary: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, paddingVertical: 14, backgroundColor: colors.accent },
  pillPrimaryText: { color: colors.onAccent, fontSize: 16, fontWeight: '700' },
  pillGhost: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, paddingVertical: 14, backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: 'rgba(44,49,58,0.9)' },
  pillGhostText: { color: colors.text, fontSize: 16, fontWeight: '600' },
});
