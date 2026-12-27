import { useEffect, useRef, useState } from 'react';
import { Animated, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import Reanimated from 'react-native-reanimated';
import { Rail } from '../../components/Rail';
import { ServiceSheet, type SheetItem } from '../../components/ServiceSheet';
import { Skeleton } from '../../components/Skeleton';
import { fetchPopular, fetchProviders, fetchTitle } from '../../lib/titles';
import { fetchEpisodes, type Episode } from '../../lib/episodes';
import { addToHistory, toggleInList, readList } from '../../lib/store';
import { DOWNLOAD_NOTE } from '../../lib/legal';
import { SITE_URL } from '../../lib/config';
import { colors } from '../../lib/theme';
import type { Provider, Title } from '../../lib/types';

/** A title page. Watch and Download buttons open the website's leaving page, which makes the signed link. */
export default function TitlePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [title, setTitle] = useState<Title | null>(null);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [inList, setInList] = useState(false);
  const [liked, setLiked] = useState(false);
  const [forYou, setForYou] = useState<Title[]>([]);
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState<'watch' | 'download' | null>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const headerOpacity = scrollY.interpolate({ inputRange: [120, 220], outputRange: [0, 1], extrapolate: 'clamp' });
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!id) return;
    fetchTitle(id)
      .then(async (t) => {
        if (!t) { setError('This title is not available.'); return; }
        setTitle(t);
        Animated.timing(fade, { toValue: 1, duration: 320, useNativeDriver: true }).start();
        const item = { id: t.id, name: t.name, poster_url: t.poster_url, kind: t.kind };
        await addToHistory(item);
        setInList((await readList('myList')).some((i) => i.id === t.id));
        setLiked((await readList('myLikes')).some((i) => i.id === t.id));
        setProviders(await fetchProviders(t.id));
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load this title.'));
    fetchPopular(12).then(setForYou).catch(() => {});
  }, [id]);

  if (error) return <View style={styles.wrap}><Stack.Screen options={{ title: 'Title' }} /><Text style={styles.muted}>{error}</Text></View>;
  if (!title) return (
    <View style={styles.wrap}>
      <Stack.Screen options={{ title: 'Title' }} />
      <Skeleton width="100%" height={200} radius={0} />
      <View style={{ padding: 16, gap: 12 }}>
        <Skeleton width="70%" height={26} />
        <Skeleton width="40%" height={14} />
        <Skeleton width="100%" height={70} />
        <Skeleton width="100%" height={46} radius={999} />
      </View>
    </View>
  );

  const item = { id: title.id, name: title.name, poster_url: title.poster_url, kind: title.kind };

  async function onList() {
    setInList(await toggleInList('myList', item));
  }
  async function onLike() {
    setLiked(await toggleInList('myLikes', item));
  }

  // The website's leaving page makes the link, which expires after 30 minutes.
  function sheetItems(kind: 'watch' | 'download'): SheetItem[] {
    return providers
      .filter((p) => kind === 'watch' || p.hasDownload)
      .map((p) => ({
        key: `${kind}-${p.provider_id}`,
        label: `${kind === 'watch' ? 'Watch on' : 'Download on'} ${p.name}`,
        detail: [p.fileSize, p.resolution].filter(Boolean).join(' · ') || null,
        url: `${SITE_URL}/watch/${title!.id}?p=${p.provider_id}&k=${kind}`,
      }));
  }

  return (
    <Animated.ScrollView
      style={styles.wrap}
      contentContainerStyle={{ paddingBottom: 40 }}
      scrollEventThrottle={16}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
    >
      <Stack.Screen options={{ title: title.name, headerShown: false }} />
      {/* Own top bar: transparent over the poster, fades to solid as the user scrolls. */}
      <Animated.View pointerEvents="box-none" style={[styles.topBar, { opacity: headerOpacity }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(16,18,21,0.92)' }]} />
      </Animated.View>
      <View pointerEvents="box-none" style={styles.topRow}>
        <Pressable style={styles.backBtn} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Animated.Text style={[styles.topTitle, { opacity: headerOpacity }]} numberOfLines={1}>{title.name}</Animated.Text>
      </View>
      {title.backdrop_url || title.poster_url ? (
        <Reanimated.View sharedTransitionTag={`poster-${title.id}`} style={{ width: '100%', height: 200, overflow: 'hidden' }}>
        <Animated.Image
          source={{ uri: title.backdrop_url ?? title.poster_url! }}
          style={[
            styles.hero,
            {
              transform: [
                { translateY: scrollY.interpolate({ inputRange: [-200, 0, 300], outputRange: [-100, 0, 120], extrapolate: 'clamp' }) },
                { scale: scrollY.interpolate({ inputRange: [-200, 0], outputRange: [1.4, 1], extrapolateRight: 'clamp' }) },
              ],
            },
          ]}
        />
        </Reanimated.View>
      ) : null}
      <Animated.View style={[styles.body, { opacity: fade }]}>
        <Text style={styles.name}>{title.name}</Text>
        <Text style={styles.meta}>{[title.kind === 'tv' ? 'Series' : 'Film', title.release_year, title.rating ? `★ ${title.rating}` : null].filter(Boolean).join(' · ')}</Text>
        {title.synopsis ? <Text style={styles.synopsis}>{title.synopsis}</Text> : null}

        <View style={styles.actions}>
          <Pressable style={styles.pill} onPress={onList} accessibilityRole="button"><Text style={styles.pillText}>{inList ? 'In My List' : 'Add to list'}</Text></Pressable>
          <Pressable style={styles.pill} onPress={onLike} accessibilityRole="button"><Text style={styles.pillText}>{liked ? 'Liked' : 'Like'}</Text></Pressable>
        </View>

        {providers.length > 0 && (
          <View style={styles.serviceBlock}>
            <Pressable style={styles.serviceBtn} onPress={() => setSheet('watch')} accessibilityRole="button">
              <Text style={styles.serviceText}>Watch now</Text>
            </Pressable>
            {providers.some((p) => p.hasDownload) && (
              <Pressable style={styles.serviceBtnAlt} onPress={() => setSheet('download')} accessibilityRole="button">
                <Text style={styles.serviceTextAlt}>Download</Text>
              </Pressable>
            )}
          </View>
        )}
        <ServiceSheet
          visible={sheet !== null}
          heading={sheet === 'download' ? 'Download from' : 'Watch from'}
          items={sheet ? sheetItems(sheet) : []}
          onClose={() => setSheet(null)}
        />
        {providers.length > 0 && <Text style={styles.note}>{DOWNLOAD_NOTE}</Text>}
        {providers.length === 0 && <Text style={styles.muted}>No service is listed for this title yet.</Text>}
        {title.kind === 'tv' && <Episodes titleId={title.id} />}
      </Animated.View>

      <Rail label="For you" titles={forYou} />
    </Animated.ScrollView>
  );
}

function Episodes({ titleId }: { titleId: string }) {
  const [eps, setEps] = useState<Episode[] | null>(null);
  const [season, setSeason] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchEpisodes(titleId)
      .then((list) => { setEps(list); setSeason(list[0]?.season ?? null); })
      .catch(() => setFailed(true));
  }, [titleId]);

  if (failed) return <Text style={styles.muted}>Episodes could not load.</Text>;
  if (!eps) return <Text style={styles.muted}>Loading episodes…</Text>;
  if (eps.length === 0) return <Text style={styles.muted}>No episodes listed yet.</Text>;

  const seasons = [...new Set(eps.map((e) => e.season))];
  const shown = eps.filter((e) => e.season === season);

  function open(providerId: number, episodeId: string, kind: 'watch' | 'download') {
    Linking.openURL(`${SITE_URL}/watch/${titleId}?p=${providerId}&k=${kind}&e=${episodeId}`);
  }

  return (
    <View style={{ gap: 10, marginTop: 14 }}>
      <Text style={styles.sectionLabel}>Episodes</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {seasons.map((s) => (
          <Pressable key={s} onPress={() => setSeason(s)} style={[styles.pill, s === season && styles.pillOn]} accessibilityRole="button">
            <Text style={styles.pillText}>Season {s}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {shown.map((e) => (
        <View key={e.id} style={styles.epRow}>
          <Text style={styles.epName}>Episode {e.episode}{e.name ? ` · ${e.name}` : ''}</Text>
          {e.links.length === 0 && <Text style={styles.muted}>No service listed for this episode yet.</Text>}
          {e.links.map((l) => (
            <View key={l.providerId} style={styles.serviceBlock}>
              <Pressable style={styles.serviceBtn} onPress={() => open(l.providerId, e.id, 'watch')} accessibilityRole="button">
                <Text style={styles.serviceText}>Watch on {l.name}</Text>
              </Pressable>
              {l.hasDownload && (
                <Pressable style={styles.serviceBtnAlt} onPress={() => open(l.providerId, e.id, 'download')} accessibilityRole="button">
                  <Text style={styles.serviceTextAlt}>Download on {l.name}</Text>
                </Pressable>
              )}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 96, zIndex: 5 },
  topRow: { position: 'absolute', top: 0, left: 0, right: 0, height: 96, zIndex: 6, flexDirection: 'row', alignItems: 'flex-end', paddingBottom: 12, paddingHorizontal: 12, gap: 10 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  backText: { color: '#f2f2f2', fontSize: 26, marginTop: -3 },
  topTitle: { flex: 1, color: '#f2f2f2', fontSize: 17, fontWeight: '700' },
  sectionLabel: { color: colors.text, fontSize: 18, fontWeight: '700' },
  pillOn: { backgroundColor: colors.accent },
  epRow: { gap: 8, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.card },
  epName: { color: colors.text, fontSize: 15, fontWeight: '600' },
  wrap: { flex: 1, backgroundColor: colors.bg },
  hero: { width: '100%', height: 200, backgroundColor: colors.card },
  body: { padding: 16, gap: 10 },
  name: { color: colors.text, fontSize: 24, fontWeight: '800' },
  meta: { color: colors.muted, fontSize: 13 },
  synopsis: { color: colors.text, fontSize: 15, lineHeight: 22, marginTop: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 },
  pill: { backgroundColor: colors.card, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 },
  pillText: { color: colors.text, fontWeight: '600' },
  serviceBlock: { gap: 8 },
  serviceBtn: { backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 13, alignItems: 'center' },
  serviceText: { color: '#06140e', fontWeight: '700' },
  serviceBtnAlt: { backgroundColor: colors.card, borderRadius: 999, paddingVertical: 13, alignItems: 'center' },
  serviceTextAlt: { color: colors.text, fontWeight: '600' },
  note: { color: colors.muted, fontSize: 12, marginTop: 4 },
  muted: { color: colors.muted, margin: 16 },
});
