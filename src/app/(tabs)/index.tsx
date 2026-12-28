import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Skeleton } from '../../components/Skeleton';
import { Rail } from '../../components/Rail';
import { fetchPopular } from '../../lib/titles';
import { fetchActiveCollections, fetchCollectionTitles, resolveLabel } from '../../lib/collections';
import { isConfigured } from '../../lib/config';
import { colors } from '../../lib/theme';
import { AdBanner } from '../../components/AdBanner';
import type { Title } from '../../lib/types';

type Row = { key: string; label: string; titles: Title[] };

/** Category chips from the Stitch Home screen. "Trending" shows every row; the others show rows with a matching name. */
const CHIPS = ['LIVE', 'Trending', 'Nollywood', 'Movie', 'TV', 'Anime', 'K-Drama'];

export default function Home() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');
  const [chip, setChip] = useState('Trending');

  useEffect(() => {
    if (!isConfigured) { setRows([]); return; }
    (async () => {
      try {
        // "For you" sits near the top. Collections follow in the order the admin set.
        const forYou = await fetchPopular(20);
        const cols = await fetchActiveCollections();
        const colRows = await Promise.all(
          cols.map(async (c) => ({ key: `c${c.id}`, label: resolveLabel(c.label), titles: await fetchCollectionTitles(c).catch(() => [] as Title[]) })),
        );
        setRows([{ key: 'for-you', label: 'For you', titles: forYou }, ...colRows.filter((r) => r.titles.length > 0)]);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not load titles.');
        setRows([]);
      }
    })();
  }, []);

  // A chip shows only once a collection with a matching name exists. Trending always shows.
  const chipList = useMemo(() => {
    const matched = CHIPS.filter((c) => c === 'Trending' || (rows ?? []).some((r) => r.label.toLowerCase().includes(c.toLowerCase())));
    return matched;
  }, [rows]);

  const shown = useMemo(() => {
    if (!rows) return null;
    if (chip === 'Trending' || chip === 'LIVE') return rows;
    const want = chip.toLowerCase();
    return rows.filter((r) => r.label.toLowerCase().includes(want));
  }, [rows, chip]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Stitch top bar: logo, search pill, notifications. */}
      <View style={styles.topBar}>
        <View style={styles.logo}>
          <MaterialIcons name="play-circle-filled" size={20} color={colors.accent} />
        </View>
        <Pressable style={styles.searchPill} onPress={() => router.push('/search')} accessibilityRole="search" accessibilityLabel="Search titles">
          <View style={styles.searchLeft}>
            <MaterialIcons name="search" size={18} color={colors.muted} />
            <Text style={styles.searchText} numberOfLines={1}>Search titles, films, series…</Text>
          </View>
          <Text style={styles.searchAction}>Search</Text>
        </Pressable>
        <Pressable style={styles.bell} onPress={() => router.push('/me/announcements')} accessibilityRole="button" accessibilityLabel="Announcements">
          <MaterialIcons name="notifications" size={18} color={colors.text} />
        </Pressable>
      </View>

      {/* Category chips. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} accessibilityRole="tablist">
        {chipList.map((c) => {
          const on = chip === c;
          const isLive = c === 'LIVE';
          return (
            <Pressable
              key={c}
              onPress={() => setChip(c)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[styles.chip, on && styles.chipOn, isLive && styles.chipLive]}
            >
              {isLive ? <MaterialIcons name="sensors" size={14} color={colors.danger} /> : null}
              <Text style={[styles.chipText, on && styles.chipTextOn, isLive && styles.chipTextLive]}>{c}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.content}>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {shown === null && (
          <View style={{ padding: 16, gap: 18 }}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={{ gap: 8 }}>
                <Skeleton width="40%" height={16} />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {[0, 1, 2].map((j) => <Skeleton key={j} width="30%" height={150} />)}
                </View>
              </View>
            ))}
          </View>
        )}
        {shown?.map((r, i) => (
          <View key={r.key}>
            <Rail label={r.label} titles={r.titles} />
            {i > 0 && i % 2 === 0 && <AdBanner />}
          </View>
        ))}
        {shown && shown.length === 0 && !error && <Text style={styles.muted}>Nothing in {chip} yet.</Text>}
        {rows && rows.length === 0 && !error && <Text style={styles.muted}>Nothing here yet.</Text>}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  logo: {
    width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)',
  },
  searchPill: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10,
    height: 40, borderRadius: 20, paddingHorizontal: 14,
    backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)',
  },
  searchLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  searchText: { color: colors.muted, fontSize: 14, flexShrink: 1 },
  searchAction: { color: colors.accent, fontSize: 12, fontWeight: '700' },
  bell: {
    width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)',
  },
  chips: { paddingHorizontal: 16, gap: 8, paddingBottom: 12 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: 999, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
  },
  chipOn: { backgroundColor: colors.accent, borderColor: 'rgba(255,255,255,0.4)' },
  chipLive: { borderColor: 'rgba(255,90,90,0.5)' },
  chipText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  chipTextOn: { color: '#06140e', fontWeight: '800' },
  chipTextLive: { color: colors.danger, fontWeight: '800' },
  content: { paddingTop: 4 },
  muted: { color: colors.muted, marginHorizontal: 16 },
  error: { color: colors.danger, marginHorizontal: 16, marginBottom: 12 },
});
