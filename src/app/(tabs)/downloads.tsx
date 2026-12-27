import { EmptyState } from '../../components/EmptyState';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as MediaLibrary from 'expo-media-library';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Grid } from '../../components/Grid';
import { askVideoPermission, checkVideoPermission, listFolderVideos, listLocalVideos, withSize } from '../../lib/local';
import { AdBanner } from '../../components/AdBanner';
import { fetchPopular } from '../../lib/titles';
import { SORTS, formatSize, sortVideos, type LocalVideo, type SortKey } from '../../lib/format';
import { colors } from '../../lib/theme';
import type { Title } from '../../lib/types';

/** Only videos stored on the phone are listed here. Website download links never appear in this list. */
export default function Downloads() {
  const [videos, setVideos] = useState<LocalVideo[] | null>(null);
  const [denied, setDenied] = useState(false);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<SortKey>('newest');
  const [forYou, setForYou] = useState<Title[]>([]);

  // Reads the list only if access is already on. Otherwise the explanation card asks first.
  const load = useCallback(async () => {
    const perm = await checkVideoPermission();
    const folder = await listFolderVideos();
    if (perm === 'denied') { setDenied(true); setVideos(folder); return; }
    setDenied(false);
    const media = await listLocalVideos();
    const seen = new Set(media.map((v) => v.filename + '|' + v.creationTime));
    setVideos([...media, ...folder.filter((v) => !seen.has(v.filename + '|' + v.creationTime))]);
  }, []);

  useFocusEffect(useCallback(() => { load().catch(() => setVideos([])); }, [load]));

  async function allowAccess() {
    const perm = await askVideoPermission();
    if (perm === 'granted') { setDenied(false); await load(); }
    else Alert.alert('Videos', 'Turn on video access for Tooliva in your phone settings to see your videos here.');
  }
  useEffect(() => { fetchPopular(12).then(setForYou).catch(() => {}); }, []);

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

  // Sending needs a real file path, so the asset's local file is looked up first.
  async function send(v: LocalVideo) {
    const info = await MediaLibrary.getAssetInfoAsync(v.id).catch(() => null);
    const path = info?.localUri ?? v.uri;
    router.push({ pathname: '/share/send', params: { path, name: v.filename, size: v.size != null ? String(v.size) : '' } });
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.head}>
        <Text style={styles.title}>Downloads</Text>
        <Pressable style={styles.recv} onPress={() => router.push('/share/receive')} accessibilityRole="button">
          <Text style={styles.recvText}>Receive</Text>
        </Pressable>
      </View>
      <TextInput
        style={styles.search}
        value={q}
        onChangeText={setQ}
        placeholder="Search videos"
        placeholderTextColor={colors.muted}
        accessibilityLabel="Search your videos"
        autoCorrect={false}
      />
      <View style={styles.sorts}>
        {SORTS.map((s) => (
          <Pressable key={s.key} onPress={() => setSort(s.key)} style={[styles.chip, sort === s.key && styles.chipOn]} accessibilityRole="button" accessibilityState={{ selected: sort === s.key }}>
            <Text style={[styles.chipText, sort === s.key && styles.chipTextOn]}>{s.label}</Text>
          </Pressable>
        ))}
      </View>

      {denied && (
        <View style={styles.box}>
          <Text style={styles.muted}>To show the videos saved on your phone, Tooliva needs permission to read video files. It only reads the list. It never uploads or copies them.</Text>
          <Pressable style={styles.btn} onPress={() => allowAccess()}>
            <Text style={styles.btnText}>Allow access</Text>
          </Pressable>
        </View>
      )}

      {videos === null && <Text style={styles.muted}>Loading…</Text>}
      {videos && !denied && shown.length === 0 && (q ? <Text style={styles.muted}>No videos match.</Text> : <EmptyState title="No videos on this phone yet" text="Videos you save or receive show up here. Move files into your Tooliva folder to see them." />)}

      <FlatList
        data={shown}
        keyExtractor={(v) => v.id}
        renderItem={({ item }) => (
          <Pressable style={styles.row} onPress={() => play(item)} accessibilityRole="button" accessibilityLabel={`Play ${item.filename}`}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={1}>{item.filename}</Text>
              <Text style={styles.meta}>{[formatSize(item.size)].filter(Boolean).join(' · ')}</Text>
            </View>
            <Pressable style={styles.sendBtn} onPress={() => send(item)} accessibilityRole="button" accessibilityLabel={`Send ${item.filename}`}>
              <Text style={styles.sendText}>Send</Text>
            </Pressable>
            <View style={styles.play}><Text style={styles.playText}>Play</Text></View>
          </Pressable>
        )}
        ListFooterComponent={
          <View style={{ paddingBottom: 40 }}>
            <AdBanner />
            <Text style={styles.label}>For you</Text>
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
  title: { color: colors.text, fontSize: 26, fontWeight: '800' },
  recv: { backgroundColor: colors.card, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  recvText: { color: colors.accent, fontWeight: '700' },
  sendBtn: { borderWidth: 1, borderColor: colors.accent, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  sendText: { color: colors.accent, fontWeight: '700' },
  search: { backgroundColor: colors.card, color: colors.text, borderRadius: 12, paddingHorizontal: 16, height: 44, fontSize: 15, marginHorizontal: 16 },
  sorts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 16 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.accent },
  chipText: { color: colors.muted, fontSize: 12 },
  chipTextOn: { color: '#06140e', fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  name: { color: colors.text, fontSize: 15 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  play: { backgroundColor: colors.accent, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  playText: { color: '#06140e', fontWeight: '700' },
  muted: { color: colors.muted, marginHorizontal: 16, marginVertical: 8 },
  box: { margin: 16, padding: 16, backgroundColor: colors.card, borderRadius: 12, gap: 12 },
  btn: { alignSelf: 'flex-start', backgroundColor: colors.accent, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  btnText: { color: '#06140e', fontWeight: '700' },
  label: { color: colors.text, fontSize: 18, fontWeight: '700', marginLeft: 16, marginTop: 24, marginBottom: 12 },
});
