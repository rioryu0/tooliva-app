import { EmptyState } from '../../components/EmptyState';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../../components/Text';

import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { getFreeDiskStorageAsync, getTotalDiskCapacityAsync } from 'expo-file-system/legacy';
import { router, useFocusEffect } from 'expo-router';
import { Grid } from '../../components/Grid';
import { listFolderVideos, withSize } from '../../lib/local';
import { getReceiveDir, folderName, pickReceiveDir } from '../../lib/received';
import { AdBanner } from '../../components/AdBanner';
import { fetchPopular } from '../../lib/titles';
import { formatSize, sortVideos, type LocalVideo, type SortKey } from '../../lib/format';
import { colors } from '../../lib/theme';
import type { Title } from '../../lib/types';

const GB = 1024 * 1024 * 1024;

/** Stitch shows these three sorts. */
const SORTS: { key: SortKey; label: string }[] = [
  { key: 'newest', label: 'Newest first' },
  { key: 'name_asc', label: 'Name A to Z' },
  { key: 'size_desc', label: 'File size' },
];

/** Stitch Downloads. Lists every video in the one download folder the user picked, and nothing else. */
export default function Downloads() {
  const [folder, setFolder] = useState<string | null>(null);
  const [videos, setVideos] = useState<LocalVideo[] | null>(null);
  const [space, setSpace] = useState<{ free: number; total: number } | null>(null);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<SortKey>('newest');
  const [forYou, setForYou] = useState<Title[]>([]);

  const load = useCallback(async () => {
    const dir = await getReceiveDir();
    setFolder(dir);
    if (!dir) { setVideos([]); return; }
    setVideos(await listFolderVideos());
  }, []);

  useFocusEffect(useCallback(() => { load().catch(() => setVideos([])); }, [load]));

  useEffect(() => {
    Promise.all([getFreeDiskStorageAsync(), getTotalDiskCapacityAsync()])
      .then(([free, total]) => setSpace({ free, total }))
      .catch(() => setSpace(null));
  }, []);

  async function chooseFolder() {
    const uri = await pickReceiveDir();
    if (uri) await load();
  }

  const loadForYou = useCallback(() => { fetchPopular(9).then(setForYou).catch(() => {}); }, []);
  useEffect(() => { loadForYou(); }, [loadForYou]);

  // Sizes are looked up only when a size sort is picked, so the list opens quickly.
  useEffect(() => {
    if (!videos || (sort !== 'size_desc' && sort !== 'size_asc')) return;
    if (videos.every((v) => v.size !== null)) return;
    let alive = true;
    (async () => {
      const filled: LocalVideo[] = [];
      for (const v of videos) filled.push(await withSize(v));
      if (alive) setVideos(filled);
    })();
    return () => { alive = false; };
  }, [sort, videos]);

  const shown = useMemo(() => {
    if (!videos) return [];
    const term = q.trim().toLowerCase();
    const filtered = term ? videos.filter((v) => v.filename.toLowerCase().includes(term)) : videos;
    return sortVideos(filtered, sort);
  }, [videos, q, sort]);

  function play(v: LocalVideo) {
    router.push({ pathname: '/player', params: { uri: v.uri, name: v.filename } });
  }

  function send(v: LocalVideo) {
    router.push({ pathname: '/share/send', params: { path: v.uri, name: v.filename, size: v.size != null ? String(v.size) : '' } });
  }

  const usedPct = space ? Math.min(100, Math.max(0, ((space.total - space.free) / space.total) * 100)) : 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.head}>
        <Text style={styles.title}>Downloads</Text>
        <Pressable style={styles.transfer} onPress={() => router.push('/share')} accessibilityRole="button" accessibilityLabel="Transfer">
          <MaterialIcons name="swap-horiz" size={16} color={colors.accent} />
          <Text style={styles.transferText}>Transfer</Text>
        </Pressable>
      </View>

      <View style={styles.searchPill}>
        <MaterialIcons name="search" size={18} color={colors.muted} />
        <TextInput
          style={styles.search}
          value={q}
          onChangeText={setQ}
          placeholder="Search videos"
          placeholderTextColor={colors.muted}
          accessibilityLabel="Search your videos"
          autoCorrect={false}
        />
      </View>

      {/* Phone storage, read from the device. */}
      <View style={styles.storage}>
        <View style={styles.countRow}>
          <Text style={styles.countLabel}>{folder ? `Downloaded · ${videos?.length ?? 0} videos in ${folderName(folder)}` : 'Downloaded · no folder chosen'}</Text>
          <Text style={styles.mono}>{space ? `${((space.free) / GB).toFixed(1)} GB available` : '…'}</Text>
        </View>
        <View style={styles.bar}>
          <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.barFill, { width: `${usedPct}%` }]} />
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.sorts}>
        {SORTS.map((s) => {
          const on = sort === s.key;
          return (
            <Pressable key={s.key} onPress={() => setSort(s.key)} style={[styles.chip, on && styles.chipOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{s.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {folder === null && videos !== null && (
        <View style={styles.box}>
          <Text style={styles.muted}>Pick the download folder. MusePlay lists every video inside it. It only reads the list and never uploads or copies the files.</Text>
          <Pressable style={styles.btn} onPress={chooseFolder} accessibilityRole="button">
            <Text style={styles.btnText}>Choose download folder</Text>
          </Pressable>
        </View>
      )}

      {videos === null && <Text style={styles.muted}>Loading…</Text>}
      <FlatList
        data={shown}
        keyExtractor={(v) => v.id}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
        ListEmptyComponent={
          videos && folder ? (
            q ? <Text style={styles.muted}>No videos match.</Text> : <EmptyState title="No videos in this folder" text="Videos in your download folder show up here." />
          ) : undefined
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.thumb}>
              <MaterialIcons name="movie" size={22} color={colors.muted} />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
              <Text style={styles.name} numberOfLines={1}>{item.filename}</Text>
              <Text style={styles.meta}>{formatSize(item.size) || 'Video'}</Text>
            </View>
            <Pressable style={styles.sendBtn} onPress={() => send(item)} accessibilityRole="button" accessibilityLabel={`Send ${item.filename}`} hitSlop={6}>
              <MaterialIcons name="send" size={16} color={colors.accent} />
            </Pressable>
            <Pressable onPress={() => play(item)} accessibilityRole="button" accessibilityLabel={`Play ${item.filename}`} style={styles.playWrap}>
              <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.play}>
                <MaterialIcons name="play-arrow" size={16} color={colors.onAccent} />
                <Text style={styles.playText}>Play</Text>
              </LinearGradient>
            </Pressable>
          </View>
        )}
        ListFooterComponent={
          <View style={{ paddingTop: 20, paddingBottom: 120, gap: 12 }}>
            <AdBanner />
            <View style={styles.rowBetween}>
              <Text style={styles.subhead}>For you</Text>
              <Pressable onPress={loadForYou} style={styles.refresh} accessibilityRole="button">
                <MaterialIcons name="refresh" size={15} color={colors.accent} />
                <Text style={styles.refreshText}>Refresh new content</Text>
              </Pressable>
            </View>
            <Grid titles={forYou} />
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 16, marginTop: 8, marginBottom: 12 },
  title: { color: colors.text, fontSize: 30, letterSpacing: -0.3 },
  transfer: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999,
    backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: 'rgba(46,229,157,0.5)',
  },
  transferText: { color: colors.accent, fontSize: 12, fontWeight: '600' },
  searchPill: {
    flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, borderRadius: 22, paddingHorizontal: 14,
    marginHorizontal: 16, backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: colors.line,
  },
  search: { flex: 1, color: colors.text, fontSize: 14, padding: 0 },
  storage: { marginHorizontal: 16, marginTop: 14, padding: 14, borderRadius: 16, backgroundColor: 'rgba(27,30,35,0.8)', borderWidth: 1, borderColor: 'rgba(44,49,58,0.6)', gap: 10 },
  countRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  countLabel: { color: colors.text, fontSize: 13, fontWeight: '600' },
  mono: { color: colors.accent, fontSize: 12, fontVariant: ['tabular-nums'] },
  bar: { height: 6, borderRadius: 3, backgroundColor: colors.cardHighest, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  sorts: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: 'rgba(44,49,58,0.6)' },
  chipOn: { backgroundColor: colors.accent, borderColor: 'transparent' },
  chipText: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  chipTextOn: { color: colors.onAccent, fontWeight: '700' },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 18,
    backgroundColor: 'rgba(27,30,35,0.8)', borderWidth: 1, borderColor: 'rgba(44,49,58,0.6)',
  },
  thumb: { width: 52, height: 72, borderRadius: 12, backgroundColor: colors.cardHigh, alignItems: 'center', justifyContent: 'center' },
  name: { color: colors.text, fontSize: 15, fontWeight: '600' },
  meta: { color: colors.muted, fontSize: 12, fontVariant: ['tabular-nums'] },
  sendBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(46,229,157,0.5)' },
  playWrap: { borderRadius: 999, overflow: 'hidden' },
  play: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8 },
  playText: { color: colors.onAccent, fontWeight: '700', fontSize: 13 },
  subhead: { color: colors.text, fontSize: 16, fontWeight: '600' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  refresh: {
    flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999,
    backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: colors.line,
  },
  refreshText: { color: colors.accent, fontSize: 12, fontWeight: '600' },
  muted: { color: colors.muted, marginHorizontal: 16, marginVertical: 8 },
  box: { margin: 16, padding: 16, backgroundColor: colors.card, borderRadius: 12, gap: 12 },
  btn: { alignSelf: 'flex-start', backgroundColor: colors.accent, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  btnText: { color: colors.onAccent, fontWeight: '700' },
});
