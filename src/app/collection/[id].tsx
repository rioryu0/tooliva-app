import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Text } from '../../components/Text';
import { fetchActiveCollections, fetchCollectionTitles, resolveLabel } from '../../lib/collections';
import { colors } from '../../lib/theme';
import { SITE_URL } from '../../lib/config';
import type { Title } from '../../lib/types';

type Filter = 'All' | 'Films' | 'Series' | 'Top Rated';

/** Stitch "Collection details": header, curated hero card, filter tabs, and ranked title rows. */
export default function CollectionPage() {
  const { id, label } = useLocalSearchParams<{ id: string; label?: string }>();
  const [titles, setTitles] = useState<Title[] | null>(null);
  const [name, setName] = useState(label ?? 'Collection');
  const [filter, setFilter] = useState<Filter>('All');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const cols = await fetchActiveCollections();
        const found = cols.find((c) => String(c.id) === String(id));
        if (!found) { if (alive) setTitles([]); return; }
        if (alive) setName(resolveLabel(found.label));
        const list = await fetchCollectionTitles(found, 60);
        if (alive) setTitles(list);
      } catch {
        if (alive) setTitles([]);
      }
    })();
    return () => { alive = false; };
  }, [id]);

  const all = titles ?? [];
  const shown = useMemo(() => {
    if (filter === 'Films') return all.filter((t) => t.kind !== 'tv');
    if (filter === 'Series') return all.filter((t) => t.kind === 'tv');
    if (filter === 'Top Rated') return [...all].sort((a, b) => Number(b.rating ?? 0) - Number(a.rating ?? 0));
    return all;
  }, [all, filter]);
  const posters = all.slice(0, 3);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable style={styles.round} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back to Collections">
            <MaterialIcons name="arrow-back" size={20} color={colors.text} />
          </Pressable>
          <Text style={styles.headline} numberOfLines={1}>{name}</Text>
        </View>
        <Pressable
          style={styles.round}
          accessibilityRole="button"
          accessibilityLabel="Share collection"
          onPress={() => Share.share({ message: `${label ?? 'A collection'} on MusePlay: ${SITE_URL}/collections` }).catch(() => {})}
        >
          <MaterialIcons name="share" size={18} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={styles.posterRow}>
            {posters.map((t, i) => (
              <View key={t.id} style={[styles.heroPoster, i === 0 && styles.hp0, i === 1 && styles.hp1, i === 2 && styles.hp2]}>
                {t.poster_url ? <Image source={{ uri: t.poster_url }} style={styles.heroImg} /> : null}
              </View>
            ))}
          </View>
          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Curated Collection</Text>
              <Text style={styles.badgeDot}>·</Text>
              <Text style={styles.badgeMono}>{all.length} titles</Text>
            </View>
          </View>
          <Text style={styles.heroBody}>Titles curated by MusePlay editors.</Text>
          <View style={styles.heroButtons}>
            <Pressable style={styles.btnPrimary} accessibilityRole="button">
              <MaterialIcons name="bookmark" size={18} color={colors.onAccent} />
              <Text style={styles.btnPrimaryText}>Saved</Text>
            </Pressable>
            <Pressable style={styles.btnGhost} onPress={() => all[0] && router.push(`/title/${all[0].id}`)} accessibilityRole="button">
              <MaterialIcons name="play-arrow" size={18} color={colors.text} />
              <Text style={styles.btnGhostText}>Start watching</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.tabs} accessibilityRole="tablist">
          {(['All', 'Films', 'Series', 'Top Rated'] as Filter[]).map((f) => {
            const on = filter === f;
            const label = f === 'All' ? `All (${all.length})` : f;
            return (
              <Pressable key={f} onPress={() => setFilter(f)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[styles.tab, on && styles.tabOn]}>
                <Text style={[styles.tabText, on && styles.tabTextOn]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>

        {titles === null && <Text style={styles.muted}>Loading…</Text>}
        {titles && shown.length === 0 && <Text style={styles.muted}>No titles in this collection yet.</Text>}
        {shown.map((t) => (
          <Pressable key={t.id} style={styles.row} onPress={() => router.push(`/title/${t.id}`)} accessibilityRole="button" accessibilityLabel={t.name}>
            {t.poster_url ? <Image source={{ uri: t.poster_url }} style={styles.rowPoster} /> : <View style={[styles.rowPoster, { backgroundColor: colors.cardHigh }]} />}
            <View style={styles.rowBody}>
              <View style={styles.rowTop}>
                <Text style={styles.rowName} numberOfLines={1}>{t.name}</Text>
                {t.rating ? <Text style={styles.rating}>★ {Number(t.rating).toFixed(1)}</Text> : null}
              </View>
              <Text style={styles.meta} numberOfLines={1}>{[t.release_year, t.kind === 'tv' ? 'Series' : 'Film', t.genre].filter(Boolean).join(' · ')}</Text>
              {t.synopsis ? <Text style={styles.synopsis} numberOfLines={2}>{t.synopsis}</Text> : null}
            </View>
            <MaterialIcons name="chevron-right" size={22} color={colors.muted} />
          </Pressable>
        ))}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 },
  round: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)' },
  headline: { flex: 1, color: colors.text, fontSize: 24, fontWeight: '400' },
  content: { paddingHorizontal: 16, gap: 24, paddingBottom: 40 },
  hero: { borderRadius: 20, backgroundColor: 'rgba(27,30,35,0.85)', borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)', padding: 16, gap: 12, alignItems: 'center' },
  posterRow: { height: 128, width: '100%', alignItems: 'center', justifyContent: 'flex-end', flexDirection: 'row' },
  heroPoster: { width: 80, height: 112, borderRadius: 4, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(44,49,58,0.8)', backgroundColor: colors.cardLow },
  hp0: { transform: [{ rotate: '-6deg' }], marginRight: -18, opacity: 0.85 },
  hp1: { transform: [{ rotate: '6deg' }], marginLeft: -18, opacity: 0.85 },
  hp2: { borderColor: 'rgba(46,229,157,0.7)', zIndex: 2, transform: [{ translateY: 6 }] },
  heroImg: { width: '100%', height: '100%' },
  badgeRow: { alignItems: 'center' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, backgroundColor: 'rgba(46,229,157,0.15)', borderWidth: 1, borderColor: 'rgba(46,229,157,0.4)', paddingHorizontal: 12, paddingVertical: 4 },
  badgeText: { color: colors.accent, fontSize: 12, fontWeight: '500' },
  badgeDot: { color: 'rgba(46,229,157,0.5)' },
  badgeMono: { color: colors.accent, fontSize: 12, fontWeight: '500' },
  heroBody: { color: colors.muted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  heroButtons: { flexDirection: 'row', gap: 8, alignSelf: 'stretch' },
  btnPrimary: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 999, backgroundColor: colors.accent },
  btnPrimaryText: { color: colors.onAccent, fontSize: 14, fontWeight: '600' },
  btnGhost: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 999, backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)' },
  btnGhostText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  tabs: { flexDirection: 'row', gap: 8, flexGrow: 0 },
  tab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: 'rgba(44,49,58,0.6)' },
  tabOn: { backgroundColor: colors.accent, borderColor: 'transparent' },
  tabText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  tabTextOn: { color: colors.onAccent, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: 'rgba(27,30,35,0.85)', borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)' },
  rowPoster: { width: 56, height: 84, borderRadius: 12, backgroundColor: colors.cardLow },
  rowBody: { flex: 1, minWidth: 0, gap: 4 },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rowName: { flex: 1, color: colors.text, fontSize: 16, fontWeight: '600' },
  rating: { color: colors.accent, fontSize: 12, fontWeight: '600' },
  meta: { color: colors.muted, fontSize: 12 },
  synopsis: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  muted: { color: colors.muted, fontSize: 14 },
});
