import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';

import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Skeleton } from '../../components/Skeleton';
import { Rail } from '../../components/Rail';
import { fetchFeatured, fetchForYou, fetchPopular, fetchUpcoming } from '../../lib/titles';
import { FeaturedCarousel } from '../../components/FeaturedCarousel';
import { fetchActiveCollections, fetchCollectionTitles, resolveLabel } from '../../lib/collections';
import { isConfigured } from '../../lib/config';
import { colors } from '../../lib/theme';
import { AdBanner } from '../../components/AdBanner';
import { PromoCard } from '../../components/PromoCard';
import { RotatingText } from '../../components/RotatingText';
import type { Title } from '../../lib/types';
import { EmptyState } from '../../components/EmptyState';
import { CATEGORIES, fetchCategory } from '../../lib/categories';
import { fetchTmdbRows } from '../../lib/tmdbLists';

type Row = { key: string; label: string; titles: Title[] };

/** Category chips from the Stitch Home screen. "Trending" shows every row; the others show rows with a matching name. */
const CHIPS = ['LIVE', 'Trending', 'Movie', 'TV', ...CATEGORIES.map((c) => c.label)];

export default function Home() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');
  const [chip, setChip] = useState('Trending');
  const [upcoming, setUpcoming] = useState<Title[]>([]);
  const [catTitles, setCatTitles] = useState<Title[] | null>(null);
  const [featured, setFeatured] = useState<Title[]>([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [pulling, setPulling] = useState(false);

  // Stitch "Refresh": fetches a new For you list without reloading the page.
  async function refreshForYou() {
    try {
      const forYou = await fetchForYou(20);
      setRows((prev) => (prev ? [{ key: 'for-you', label: 'For you', titles: forYou }, ...prev.filter((r) => r.key !== 'for-you')] : prev));
    } catch { /* keep the current list */ }
  }

  // Reloads on pull-to-refresh too, so admin changes show up.
  useEffect(() => { fetchUpcoming(5).then(setUpcoming).catch(() => {}); fetchFeatured(10).then(setFeatured).catch(() => {}); }, [reloadKey]);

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
        const tmdbRows = await fetchTmdbRows().catch(() => []);
        setRows([{ key: 'for-you', label: 'For you', titles: forYou }, ...colRows.filter((r) => r.titles.length > 0), ...tmdbRows]);
        setPulling(false);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not load titles.');
        setRows([]);
        setPulling(false);
      }
    })();
  }, [reloadKey]);

  // A chip shows only once a collection with a matching name exists. Trending always shows.
  const chipList = useMemo(() => {
    return CHIPS;
  }, []);

  // Search bar hints: names from the top of the home page, sliding in one at a time.
  const searchHints = useMemo(() => {
    // Only real movie and series titles. If none have loaded yet, show the category names.
    const names = (rows ?? []).flatMap((r) => r.titles.filter((t) => t.kind === 'movie' || t.kind === 'tv').slice(0, 4).map((t) => t.name));
    const unique = [...new Set(names)].slice(0, 8);
    return (unique.length ? unique : ['movies', 'series']).map((n) => `Search ${n}…`);
  }, [rows]);

  // Category chips (Hollywood, Bollywood, ...) load their own titles.
  const activeCategory = CATEGORIES.find((c) => c.label === chip) ?? null;
  useEffect(() => {
    if (!activeCategory) { setCatTitles(null); return; }
    let alive = true;
    setCatTitles(null);
    fetchCategory(activeCategory).then((t) => { if (alive) setCatTitles(t); }).catch(() => { if (alive) setCatTitles([]); });
    return () => { alive = false; };
  }, [chip]);

  const shown = useMemo(() => {
    if (!rows) return null;
    if (CATEGORIES.some((c) => c.label === chip)) return [];
    if (chip === 'Trending' || chip === 'LIVE') return rows;
    const want = chip.toLowerCase();
    return rows.filter((r) => r.label.toLowerCase().includes(want));
  }, [rows, chip]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Stitch top bar: logo, search pill, notifications. */}
      <View style={styles.topBar}>
        <View style={styles.logo}>
          <Image source={require('../../../assets/museplay-mark.png')} style={{ width: 36, height: 36 }} accessibilityLabel="MusePlay" />
        </View>
        <Pressable style={styles.searchPill} onPress={() => router.push('/search')} accessibilityRole="search" accessibilityLabel="Search titles">
          <View style={styles.searchLeft}>
            <MaterialIcons name="search" size={18} color={colors.muted} />
            <RotatingText items={searchHints} style={styles.searchText} />
          </View>
          <Text style={styles.searchAction}>Search</Text>
        </Pressable>
        <Pressable style={styles.bell} onPress={() => router.push('/me/announcements')} accessibilityRole="button" accessibilityLabel="Announcements">
          <MaterialIcons name="notifications" size={18} color={colors.text} />
        </Pressable>
      </View>

      {/* Category chips. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.chips} accessibilityRole="tablist">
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

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={() => { setPulling(true); setReloadKey((k) => k + 1); }} tintColor={colors.accent} colors={[colors.accent]} />}
      >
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
        <PromoCard slot="home" />
        {chip === 'Trending' && rows && rows[0] && rows[0].titles.length > 0 && (
          <FeaturedCarousel titles={featured.length ? featured : rows[0].titles.slice(0, 10)} />
        )}
        {chip === 'Trending' && rows && rows[0] && rows[0].titles.length > 0 && (
          <View style={{ paddingHorizontal: 16, gap: 10, marginBottom: 8 }}>
            <View style={styles.forYouHead}>
              <Text style={styles.sectionTitle}>Top Ranked Now</Text>
              <Pressable onPress={() => router.push('/search')} accessibilityRole="button" accessibilityLabel="All top ranked" style={styles.allLink}>
                <Text style={styles.refreshText}>All ›</Text>
              </Pressable>
            </View>
            {rows[0].titles.slice(0, 3).map((t, idx) => (
              <Pressable key={t.id} style={styles.rankRow} onPress={() => router.push(`/title/${t.id}`)} accessibilityRole="button" accessibilityLabel={`${idx + 1}. ${t.name}`}>
                <Text style={styles.rankNo}>{idx + 1}</Text>
                {t.poster_url ? <Image source={{ uri: t.poster_url }} style={styles.rankPoster} /> : <View style={styles.rankPoster} />}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.rankName} numberOfLines={1}>{t.name}</Text>
                  <Text style={styles.rankMeta} numberOfLines={1}>{[t.release_year, t.kind === 'tv' ? 'Series' : 'Film'].filter(Boolean).join(' · ')}</Text>
                </View>
                <MaterialIcons name="chevron-right" size={22} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        )}
        {chip === 'Trending' && upcoming.length > 0 && (
          <View style={{ paddingHorizontal: 16, gap: 10, marginBottom: 8 }}>
            <Text style={styles.sectionTitle}>Coming Soon</Text>
            {upcoming.map((t) => (
              <Pressable key={t.id} style={styles.rankRow} onPress={() => router.push(`/title/${t.id}`)} accessibilityRole="button" accessibilityLabel={`${t.name} coming soon`}>
                <View style={styles.dateBox}>
                  <Text style={styles.dateText}>{formatDay(t.release_date)}</Text>
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.rankName} numberOfLines={1}>{t.name}</Text>
                  <Text style={styles.rankMeta} numberOfLines={1}>{t.kind === 'tv' ? 'Series' : 'Film'}</Text>
                </View>
                <MaterialIcons name="chevron-right" size={22} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        )}
        {shown?.map((r, i) => (
          <View key={r.key}>
            <Rail
              label={r.label}
              titles={r.titles}
              onAll={r.key === 'for-you' ? undefined : () => router.push({ pathname: '/collection/[id]', params: { id: r.key.slice(1), label: r.label } })}
              action={r.key === 'for-you' ? (
                <Pressable onPress={refreshForYou} style={styles.refreshPill} accessibilityRole="button" accessibilityLabel="Refresh For you">
                  <MaterialIcons name="refresh" size={15} color={colors.accent} />
                  <Text style={styles.refreshText}>Refresh</Text>
                </Pressable>
              ) : undefined}
            />
            {i > 0 && i % 2 === 0 && <AdBanner />}
          </View>
        ))}
        {activeCategory && catTitles && catTitles.length > 0 && <Rail label={activeCategory.label} titles={catTitles} />}
        {activeCategory && catTitles && catTitles.length === 0 && <EmptyState title={`No ${activeCategory.label} titles yet`} text="Titles in this genre will show here when they are added." />}
        {shown && shown.length === 0 && !error && !activeCategory && <EmptyState title="No results found" text="Nothing in this section yet. Try another category." />}
        {rows && rows.length === 0 && !error && <EmptyState title="No results found" text="Nothing matched what you were looking for. Try another keyword or browse trending titles." />}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

/** "Dec 29" from a date such as 2026-12-29. */
function formatDay(d?: string | null) {
  if (!d) return '';
  const dt = new Date(d + 'T00:00:00');
  return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

/** Stitch Home featured banner: the first title in "For you", with a Play button. */
function Hero({ title }: { title: Title }) {
  const image = title.backdrop_url ?? title.poster_url;
  return (
    <Pressable style={styles.hero} onPress={() => router.push(`/title/${title.id}`)} accessibilityRole="button" accessibilityLabel={`Open ${title.name}`}>
      {image ? <Image source={{ uri: image }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
      <View style={styles.heroShade} />
      <View style={styles.heroBody}>
        <Text style={styles.heroName} numberOfLines={1}>{title.name}</Text>
        <Text style={styles.heroMeta} numberOfLines={1}>{[title.release_year, title.kind === 'tv' ? 'Series' : 'Film', title.rating ? `${title.rating} ★` : null].filter(Boolean).join(' · ')}</Text>
        <View style={styles.heroPlay}>
          <MaterialIcons name="play-arrow" size={18} color="#06140e" />
          <Text style={styles.heroPlayText}>Play</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  logo: {
    width: 36, height: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent', borderWidth: 0,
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
  chips: { paddingHorizontal: 16, paddingVertical: 6, gap: 8, paddingBottom: 12 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, minHeight: 40,
    borderRadius: 999, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
  },
  chipOn: { backgroundColor: colors.accent, borderColor: 'rgba(255,255,255,0.4)' },
  chipLive: { borderColor: 'rgba(255,90,90,0.5)' },
  chipText: { color: colors.muted, fontSize: 13, fontWeight: '600', lineHeight: 18, includeFontPadding: false },
  chipTextOn: { color: '#06140e', fontWeight: '800' },
  chipTextLive: { color: colors.danger, fontWeight: '800' },
  hero: { height: 220, marginHorizontal: 16, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.cardLow, marginBottom: 18 },
  heroShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(16,18,21,0.45)' },
  heroBody: { position: 'absolute', left: 16, right: 16, bottom: 16, gap: 6 },
  heroName: { color: '#F5F3EE', fontSize: 24, fontWeight: '800' },
  heroMeta: { color: '#C9CDD3', fontSize: 13 },
  heroPlay: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.accent, marginTop: 4 },
  heroPlayText: { color: '#06140e', fontWeight: '800', fontSize: 14 },
  sectionTitle: { color: colors.text, fontSize: 20, fontWeight: '700' },
  forYouHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: -4 },
  forYouTitle: { color: colors.text, fontSize: 20, fontWeight: '700' },
  refreshPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: colors.line },
  allLink: { paddingVertical: 4 },
  refreshText: { color: colors.accent, fontSize: 12, fontWeight: '600' },
  dateBox: { width: 56, height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardHigh },
  dateText: { color: colors.accent, fontSize: 12, fontWeight: '800' },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  rankNo: { color: colors.accent, fontSize: 26, fontWeight: '800', width: 28, textAlign: 'center' },
  rankPoster: { width: 48, height: 68, borderRadius: 8, backgroundColor: colors.cardLow },
  rankName: { color: colors.text, fontSize: 16, fontWeight: '700' },
  rankMeta: { color: colors.muted, fontSize: 13, marginTop: 2 },
  content: { paddingTop: 4 },
  muted: { color: colors.muted, marginHorizontal: 16 },
  error: { color: colors.danger, marginHorizontal: 16, marginBottom: 12 },
});
