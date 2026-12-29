import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';

import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Skeleton } from '../../components/Skeleton';
import { fetchActiveCollections, fetchCollectionTitles, resolveLabel } from '../../lib/collections';
import { isConfigured } from '../../lib/config';
import { useSavedList } from '../../lib/store';
import { colors } from '../../lib/theme';
import type { Title } from '../../lib/types';

type Group = { key: string; label: string; titles: Title[] };

/** Stitch Collections: headline, filter pills, two-column collection cards with stacked posters, then My List rows. */
export default function Collections() {
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [filter, setFilter] = useState('All');
  const saved = useSavedList('myList');
  // Pull down to refresh: bumping reloadKey runs the load again.
  const [reloadKey, setReloadKey] = useState(0);
  const [pulling, setPulling] = useState(false);

  useEffect(() => {
    if (!isConfigured) { setGroups([]); setPulling(false); return; }
    fetchActiveCollections()
      .then((cols) => Promise.all(cols.map(async (c) => ({ key: `c${c.id}`, label: resolveLabel(c.label), titles: await fetchCollectionTitles(c).catch(() => [] as Title[]) }))))
      .then((all) => setGroups(all.filter((g) => g.titles.length > 0)))
      .catch(() => setGroups([]))
      .finally(() => setPulling(false));
  }, [reloadKey]);

  // Stitch filters: All, Curated (editor collections), My Lists (your saved titles), Rankings.
  const pills = ['All', 'Curated', 'My Lists', 'Rankings'];
  const shown = useMemo(() => {
    const all = groups ?? [];
    if (filter === 'My Lists') return [];
    if (filter === 'Rankings') return all.filter((g) => /rank|top/i.test(g.label));
    return all;
  }, [groups, filter]);
  const showSaved = filter === 'All' || filter === 'My Lists';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headline}>Collections</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.pills} accessibilityRole="tablist">
          {pills.map((p) => {
            const on = filter === p;
            return (
              <Pressable key={p} onPress={() => setFilter(p)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[styles.pill, on && styles.pillOn]}>
                <Text style={[styles.pillText, on && styles.pillTextOn]}>{p}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={() => { setPulling(true); setReloadKey((k) => k + 1); }} tintColor={colors.accent} colors={[colors.accent]} />}
      >
        {groups === null && (
          <View style={styles.grid}>
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} width="48%" height={190} />)}
          </View>
        )}

        {groups && shown.length > 0 && (
          <View style={styles.grid}>
            {shown.map((g) => {
              const stack = g.titles.slice(0, 3);
              return (
                <Pressable key={g.key} style={styles.card} onPress={() => router.push({ pathname: '/collection/[id]', params: { id: g.key.slice(1), label: g.label } })} accessibilityRole="button" accessibilityLabel={g.label}>
                  <View style={styles.stack}>
                    {stack.map((t, i) => (
                      <View
                        key={t.id}
                        style={[
                          styles.stackPoster,
                          i === 0 && styles.stackLeft,
                          i === 1 && styles.stackRight,
                          i === 2 && styles.stackFront,
                        ]}
                      >
                        {t.poster_url ? <Image source={{ uri: t.poster_url }} style={styles.stackImg} /> : <View style={[styles.stackImg, { backgroundColor: colors.cardHigh }]} />}
                      </View>
                    ))}
                  </View>
                  <View style={{ gap: 4 }}>
                    <Text style={styles.cardTitle} numberOfLines={1}>{g.label}</Text>
                    <Text style={styles.cardCount}>{g.titles.length} titles</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {groups && groups.length === 0 && <Text style={styles.muted}>No collections are on right now.</Text>}
        {groups && groups.length > 0 && shown.length === 0 && filter === 'Rankings' && <Text style={styles.muted}>No rankings are on right now.</Text>}

        {showSaved && (
        <View style={{ gap: 12 }}>
          <View style={styles.rowBetween}>
            <Text style={styles.subhead}>My List</Text>
            <Text style={styles.mono}>{saved ? `${saved.length} saved` : '…'}</Text>
          </View>
          {saved && saved.length === 0 && <Text style={styles.muted}>Nothing saved yet. Add titles from their page.</Text>}
          {(saved ?? []).map((t) => (
            <Pressable key={t.id} style={styles.listRow} onPress={() => router.push(`/title/${t.id}`)} accessibilityRole="button" accessibilityLabel={t.name}>
              {t.poster_url ? <Image source={{ uri: t.poster_url }} style={styles.listImg} /> : <View style={[styles.listImg, { backgroundColor: colors.cardHigh }]} />}
              <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                <Text style={styles.listName} numberOfLines={1}>{t.name}</Text>
                <Text style={styles.listMeta} numberOfLines={1}>{t.kind === 'tv' ? 'Series' : 'Film'}</Text>
              </View>
              <MaterialIcons name="bookmark" size={20} color={colors.accent} />
            </Pressable>
          ))}
        </View>
        )}
        <View style={{ height: 120 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, gap: 12, borderBottomWidth: 0 },
  headline: { color: colors.text, fontSize: 28, fontWeight: '600', letterSpacing: -0.25 },
  pills: { gap: 8 },
  pill: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: 'rgba(44,49,58,0.6)' },
  pillOn: { backgroundColor: colors.accent, borderColor: 'transparent' },
  pillText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  pillTextOn: { color: colors.onAccent, fontWeight: '700' },
  content: { padding: 16, gap: 28 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  card: {
    width: '48%', borderRadius: 18, padding: 12, gap: 12,
    backgroundColor: 'rgba(27,30,35,0.8)', borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)',
  },
  stack: { height: 112, alignItems: 'center', justifyContent: 'flex-end' },
  stackPoster: { position: 'absolute', bottom: 0, width: 62, height: 92, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(44,49,58,0.6)' },
  stackLeft: { transform: [{ rotate: '-6deg' }, { translateX: -18 }], opacity: 0.8 },
  stackRight: { transform: [{ rotate: '6deg' }, { translateX: 18 }], opacity: 0.8 },
  stackFront: { borderColor: 'rgba(46,229,157,0.6)' },
  stackImg: { width: '100%', height: '100%' },
  cardTitle: { color: colors.text, fontSize: 14, fontWeight: '600' },
  cardCount: { color: colors.muted, fontSize: 11, fontVariant: ['tabular-nums'] },
  muted: { color: colors.muted, fontSize: 14 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  subhead: { color: colors.text, fontSize: 16, fontWeight: '600' },
  mono: { color: colors.accent, fontSize: 12, fontVariant: ['tabular-nums'] },
  listRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, borderRadius: 18,
    backgroundColor: colors.cardLow, borderWidth: 1, borderColor: 'rgba(44,49,58,0.6)',
  },
  listImg: { width: 56, height: 80, borderRadius: 8 },
  listName: { color: colors.text, fontSize: 16, fontWeight: '600' },
  listMeta: { color: colors.muted, fontSize: 12 },
});
