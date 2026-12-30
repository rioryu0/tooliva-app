import { EmptyState } from '../../components/EmptyState';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../../components/Text';

import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const RECENT_KEY = 'tooliva.recentSearches';
import { Grid } from '../../components/Grid';
import { PromoCard } from '../../components/PromoCard';
import { fetchNewest, fetchPopular, searchTitles } from '../../lib/titles';
import { isConfigured } from '../../lib/config';
import { colors } from '../../lib/theme';
import type { Title } from '../../lib/types';

/** Stitch Search: search pill with Go, underlined category tabs, top matches while typing, otherwise trending and For you. */
const TABS = ['All', 'Movie', 'Series', 'Short', 'TV', 'Sports', 'Music', 'Community'];

function matchesTab(t: Title, tab: string) {
  if (tab === 'All') return true;
  if (tab === 'Movie') return t.kind === 'movie';
  if (tab === 'Series' || tab === 'TV') return t.kind === 'tv';
  return false;
}

function meta(t: Title) {
  return [t.rating ? `★ ${t.rating}` : null, t.release_year ?? null, t.kind === 'tv' ? 'Series' : 'Film'].filter(Boolean).join(' · ');
}

export default function Search() {
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('All');
  const [forYou, setForYou] = useState<Title[]>([]);
  const [results, setResults] = useState<Title[]>([]);
  const [newest, setNewest] = useState<Title[]>([]);
  const [searching, setSearching] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(RECENT_KEY).then((raw) => { if (raw) setRecent(JSON.parse(raw)); }).catch(() => {});
  }, []);

  // Stitch "Recent": the last searches you ran, newest first, up to 6.
  const remember = (term: string) => {
    if (term.length < 2) return;
    setRecent((prev) => {
      const next = [term, ...prev.filter((x) => x.toLowerCase() !== term.toLowerCase())].slice(0, 6);
      AsyncStorage.setItem(RECENT_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };
  const clearRecent = () => {
    setRecent([]);
    AsyncStorage.removeItem(RECENT_KEY).catch(() => {});
  };

  // Pull down to refresh the suggestions and newest lists.
  const [pulling, setPulling] = useState(false);
  const loadForYou = () => {
    if (!isConfigured) return;
    fetchPopular(12).then(setForYou).catch(() => {});
  };
  const loadAll = () => {
    loadForYou();
    fetchNewest(8).then(setNewest).catch(() => {}).finally(() => setPulling(false));
  };

  useEffect(() => { loadAll(); }, []);

  const runSearch = (term: string, save = false) => {
    if (save) remember(term);
    if (timer.current) clearTimeout(timer.current);
    if (term.length < 2) { setResults([]); setSearching(false); return; }
    setSearching(true);
    timer.current = setTimeout(() => {
      searchTitles(term).then((r) => { setResults(r); setSearching(false); }).catch(() => { setResults([]); setSearching(false); });
    }, 250);
  };

  useEffect(() => { runSearch(q.trim()); }, [q]);

  const typing = q.trim().length > 0;
  const shownResults = results.filter((t) => matchesTab(t, tab));
  const trending = forYou.slice(0, 3);
  const everyone = newest.slice(0, 3).map((t) => t.name);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Search pill with Go button. */}
      <View style={styles.bar}>
        <View style={styles.pill}>
          <MaterialIcons name="search" size={18} color={colors.accent} />
          <TextInput
            style={styles.input}
            value={q}
            onChangeText={setQ}
            placeholder="Search Obsidian Odyssey, Dune..."
            placeholderTextColor={colors.muted}
            returnKeyType="search"
            onSubmitEditing={() => runSearch(q.trim(), true)}
            autoCorrect={false}
            accessibilityLabel="Search films and series"
          />
          {q.length > 0 && (
            <Pressable onPress={() => setQ('')} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10} style={styles.clear}>
              <MaterialIcons name="close" size={14} color={colors.muted} />
            </Pressable>
          )}
        </View>
        <Pressable onPress={() => runSearch(q.trim(), true)} accessibilityRole="button" accessibilityLabel="Go" style={styles.goWrap}>
          <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.go}>
            <Text style={styles.goText}>Go</Text>
          </LinearGradient>
        </Pressable>
      </View>

      {/* Underlined category tabs. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} style={[styles.tabsWrap, { flexGrow: 0 }]}>
        {TABS.map((t) => {
          const on = tab === t;
          return (
            <Pressable key={t} onPress={() => setTab(t)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[styles.tabBtn, on && styles.tabOn]}>
              <Text style={[styles.tabText, on && styles.tabTextOn]}>{t}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={() => { setPulling(true); loadAll(); }} tintColor={colors.accent} colors={[colors.accent]} />}
      >
        <PromoCard slot="browse" />
        {typing ? (
          <View style={styles.section}>
            <View style={styles.rowBetween}>
              <Text style={styles.subhead}>Top matches</Text>
              <Text style={styles.mono}>{searching ? 'Searching…' : `${shownResults.length} results`}</Text>
            </View>
            {!searching && shownResults.length === 0 && <EmptyState title="No results found" text={tab === 'All' ? 'Nothing matched what you were looking for. Try another keyword, clear active filters, or browse trending titles.' : `Nothing in ${tab} yet.`} />}
            {shownResults.map((t) => (
              <Pressable key={t.id} style={styles.resultRow} onPress={() => router.push(`/title/${t.id}`)} accessibilityRole="button" accessibilityLabel={t.name}>
                {t.poster_url ? <Image source={{ uri: t.poster_url }} style={styles.resultImg} /> : <View style={[styles.resultImg, { backgroundColor: colors.cardHigh }]} />}
                <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                  <Text style={styles.resultName} numberOfLines={1}>{t.name}</Text>
                  <Text style={styles.resultMeta} numberOfLines={1}>{meta(t)}</Text>
                </View>
                <MaterialIcons name="chevron-right" size={20} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        ) : (
          <>
            {recent.length > 0 && (
              <View style={styles.section}>
                <View style={[styles.rowGap, { justifyContent: 'space-between' }]}>
                  <Text style={styles.subhead}>Recent</Text>
                  <Pressable onPress={clearRecent} accessibilityRole="button" accessibilityLabel="Clear recent searches" hitSlop={8}>
                    <Text style={styles.refreshText}>Clear</Text>
                  </Pressable>
                </View>
                {recent.map((term) => (
                  <Pressable key={term} onPress={() => { setQ(term); runSearch(term, true); }} accessibilityRole="button" style={styles.recentRow}>
                    <MaterialIcons name="history" size={18} color={colors.muted} />
                    <Text style={styles.recentText} numberOfLines={1}>{term}</Text>
                    <MaterialIcons name="north-west" size={16} color={colors.muted} />
                  </Pressable>
                ))}
              </View>
            )}
            {everyone.length > 0 && (
              <View style={styles.section}>
                <View style={styles.rowGap}>
                  <MaterialIcons name="local-fire-department" size={18} color={colors.accent} />
                  <Text style={styles.subhead}>Everyone is searching</Text>
                </View>
                <View style={styles.chips}>
                  {everyone.map((n) => (
                    <Pressable key={n} style={styles.chip} onPress={() => setQ(n)} accessibilityRole="button">
                      <Text style={styles.chipText}>{n}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}

            {trending.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.subhead}>Trending searches</Text>
                {trending.map((t, i) => (
                  <Pressable key={t.id} style={styles.rankRow} onPress={() => router.push(`/title/${t.id}`)} accessibilityRole="button" accessibilityLabel={t.name}>
                    <View>
                      {t.poster_url ? <Image source={{ uri: t.poster_url }} style={styles.resultImg} /> : <View style={[styles.resultImg, { backgroundColor: colors.cardHigh }]} />}
                      <View style={[styles.rank, i === 0 && styles.rankTop]}>
                        <Text style={[styles.rankText, i === 0 && styles.rankTextTop]}>{i + 1}</Text>
                      </View>
                    </View>
                    <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                      <Text style={styles.resultName} numberOfLines={1}>{t.name}</Text>
                      <Text style={styles.resultMeta} numberOfLines={1}>{meta(t)}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}

            <View style={styles.section}>
              <View style={styles.rowBetween}>
                <Text style={styles.subhead}>For you</Text>
                <Pressable onPress={loadForYou} style={styles.refresh} accessibilityRole="button">
                  <MaterialIcons name="refresh" size={15} color={colors.accent} />
                  <Text style={styles.refreshText}>Refresh</Text>
                </Pressable>
              </View>
              <Grid titles={forYou} />
            </View>
          </>
        )}
        <View style={{ height: 120 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  recentText: { flex: 1, color: colors.text, fontSize: 15 },
  safe: { flex: 1, backgroundColor: colors.bg },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  pill: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, borderRadius: 22, paddingHorizontal: 14,
    backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: colors.line,
  },
  input: { flex: 1, color: colors.text, fontSize: 14, padding: 0 },
  clear: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardHighest },
  goWrap: { borderRadius: 22, overflow: 'hidden' },
  go: { height: 44, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  goText: { color: colors.onAccent, fontWeight: '700', fontSize: 14 },
  tabsWrap: { borderBottomWidth: 1, borderBottomColor: colors.line, flexGrow: 0 },
  tabs: { paddingHorizontal: 16, gap: 18 },
  tabBtn: { paddingBottom: 8, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: colors.accent },
  tabText: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  tabTextOn: { color: colors.accent },
  content: { padding: 16, gap: 28 },
  section: { gap: 12 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subhead: { color: colors.text, fontSize: 16, fontWeight: '600' },
  mono: { color: colors.accent, fontSize: 12, fontVariant: ['tabular-nums'] },
  muted: { color: colors.muted, fontSize: 14 },
  resultRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, borderRadius: 18,
    backgroundColor: 'rgba(27,30,35,0.8)', borderWidth: 1, borderColor: 'rgba(44,49,58,0.6)',
  },
  resultImg: { width: 56, height: 80, borderRadius: 8 },
  resultName: { color: colors.text, fontSize: 16, fontWeight: '600' },
  resultMeta: { color: colors.muted, fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: 'rgba(44,49,58,0.6)' },
  chipText: { color: colors.text, fontSize: 13 },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, borderRadius: 18, backgroundColor: colors.cardLow, borderWidth: 1, borderColor: 'rgba(44,49,58,0.5)' },
  rank: { position: 'absolute', top: 4, left: 4, minWidth: 20, paddingHorizontal: 4, borderRadius: 6, backgroundColor: colors.cardHighest, alignItems: 'center' },
  rankTop: { backgroundColor: colors.accent },
  rankText: { color: colors.text, fontSize: 11, fontWeight: '700' },
  rankTextTop: { color: colors.onAccent },
  refresh: {
    flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999,
    backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: colors.line,
  },
  refreshText: { color: colors.accent, fontSize: 12, fontWeight: '600' },
});
