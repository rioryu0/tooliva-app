import { SafeAreaView } from 'react-native-safe-area-context';
import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Image, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';

import { MaterialIcons } from '@expo/vector-icons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import Reanimated from 'react-native-reanimated';
import { WebView } from 'react-native-webview';
import { Rail } from '../../components/Rail';
import { ServiceSheet, type SheetItem } from '../../components/ServiceSheet';
import { Skeleton } from '../../components/Skeleton';
import { fetchPopular, fetchProviders, fetchTitle } from '../../lib/titles';
import { fetchEpisodes, type Episode } from '../../lib/episodes';
import { addToHistory, toggleInList, readList } from '../../lib/store';
import { DOWNLOAD_NOTE } from '../../lib/legal';
import { getSignedLink } from '../../lib/leave';
import { downloadToFolder, getMusePlayDir } from '../../lib/downloads';
import { SITE_URL } from '../../lib/config';
import { colors } from '../../lib/theme';
import type { CastMember, Provider, Title } from '../../lib/types';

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
  const [epSheet, setEpSheet] = useState<Episode | null>(null);
  const [dl, setDl] = useState<{ label: string; fraction: number } | null>(null);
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
  // Shares the title's public page on the website. It never shares a video.
  function onShare() {
    if (!title) return;
    Share.share({ message: `${title.name} on MusePlay: ${SITE_URL}/title/${title.id}` }).catch(() => {});
  }

  // Downloads save to the automatic MusePlay folder on this phone.
  async function startDownload(it: SheetItem) {
    if (!title || it.kind !== 'download') return;
    const root = await getMusePlayDir();
    if (!root) {
      Alert.alert('Download unavailable', 'The MusePlay download folder could not be opened. Try again.');
      return;
    }
    const season = it.episodeLabel?.match(/^S(\d+)/)?.[1];
    setDl({ label: `Preparing ${it.name}…`, fraction: 0 });
    try {
      const url = await getSignedLink({ titleId: title.id, providerId: it.providerId, kind: 'download', episodeId: it.episodeId });
      await downloadToFolder({
        url,
        title: title.name,
        season: season ? Number(season) : undefined,
        fileName: it.episodeLabel ? `${title.name} ${it.episodeLabel}.mp4` : `${title.name}.mp4`,
        onProgress: (f) => setDl({ label: `Downloading ${Math.round(f * 100)}%`, fraction: f }),
      });
      setDl(null);
      Alert.alert('Saved', 'The file is in your MusePlay folder.');
    } catch (e) {
      setDl(null);
      Alert.alert('Download failed', e instanceof Error ? e.message : 'Please try again.');
    }
  }

  // The website's leaving page makes the link, which expires one hour after first use.
  function episodeItems(ep: Episode): SheetItem[] {
    const label = `S${ep.season} E${ep.episode}${ep.name ? ` · ${ep.name}` : ''}`;
    return ep.links.flatMap((l) => {
      const base = { detail: null, providerId: l.providerId, name: l.name, episodeId: ep.id, episodeLabel: label };
      const items: SheetItem[] = [{ key: `w-${ep.id}-${l.providerId}`, label: `Watch on ${l.name}`, kind: 'watch', ...base }];
      if (l.hasDownload) items.push({ key: `d-${ep.id}-${l.providerId}`, label: `Download on ${l.name}`, kind: 'download', ...base });
      return items;
    });
  }

  function sheetItems(kind: 'watch' | 'download'): SheetItem[] {
    return providers
      .filter((p) => kind === 'watch' || p.hasDownload)
      .map((p) => ({
        key: `${kind}-${p.provider_id}`,
        label: `${kind === 'watch' ? 'Watch on' : 'Download on'} ${p.name}`,
        detail: [p.fileSize, p.resolution].filter(Boolean).join(' · ') || null,
        providerId: p.provider_id,
        kind,
        name: p.name,
      }));
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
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
      {title.trailer_key ? (
        <View style={{ width: '100%', height: 224, backgroundColor: '#000' }}>
          <WebView
            originWhitelist={['*']}
            source={{
              baseUrl: SITE_URL,
              html: `<html><body style="margin:0;background:#000"><iframe width="100%" height="100%" style="border:0" src="https://www.youtube.com/embed/${title.trailer_key.replace(/[^A-Za-z0-9_-]/g, '')}?autoplay=1&mute=1&playsinline=1&rel=0" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe></body></html>`,
            }}
            allowsFullscreenVideo
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            style={{ backgroundColor: '#000' }}
          />
        </View>
      ) : title.backdrop_url || title.poster_url ? (
        <Reanimated.View sharedTransitionTag={`poster-${title.id}`} style={{ width: '100%', height: 224, overflow: 'hidden' }}>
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
        <View style={styles.titleRow}>
          <Text style={styles.name} numberOfLines={2}>{title.name}</Text>
          {title.rating ? <Text style={styles.rating}>★ {title.rating}</Text> : null}
        </View>
        <Text style={styles.meta}>{[title.release_year, title.kind === 'tv' ? 'Series' : 'Film', title.genre].filter(Boolean).join(' · ')}</Text>
        {title.synopsis ? <Text style={styles.synopsis}>{title.synopsis}</Text> : null}

        <View style={styles.utility}>
          <Pressable style={[styles.util, inList && styles.utilOn]} onPress={onList} accessibilityRole="button">
            <MaterialIcons name="bookmark-added" size={18} color={inList ? colors.accent : colors.accent} />
            <Text style={styles.utilText}>{inList ? 'In My List' : 'Add to list'}</Text>
          </Pressable>
          <Pressable style={[styles.util, liked && styles.utilOn]} onPress={onLike} accessibilityRole="button">
            <MaterialIcons name="favorite" size={18} color={liked ? colors.accent : colors.text} />
            <Text style={styles.utilText}>{liked ? 'Liked' : 'Like'}</Text>
          </Pressable>
          <Pressable style={styles.util} onPress={onShare} accessibilityRole="button">
            <MaterialIcons name="ios-share" size={18} color={colors.text} />
            <Text style={styles.utilText}>Share</Text>
          </Pressable>
        </View>

        {providers.length > 0 && (
          <View style={styles.serviceBlock}>
            <Pressable style={styles.serviceBtn} onPress={() => setSheet('watch')} accessibilityRole="button">
              <MaterialIcons name="play-arrow" size={20} color={colors.onAccent} />
              <Text style={styles.serviceText}>Watch now</Text>
            </Pressable>
            {providers.some((p) => p.hasDownload) && (
              <Pressable style={styles.serviceBtnAlt} onPress={() => setSheet('download')} accessibilityRole="button">
                <MaterialIcons name="download" size={18} color={colors.text} />
                <Text style={styles.serviceTextAlt}>Download</Text>
              </Pressable>
            )}
          </View>
        )}
        {dl && (
          <View style={{ gap: 6 }}>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' }}>
              <View style={{ height: 6, width: `${Math.round(dl.fraction * 100)}%`, backgroundColor: colors.accent }} />
            </View>
            <Text style={{ color: colors.muted, fontSize: 13 }}>{dl.label}</Text>
          </View>
        )}
        <ServiceSheet
          visible={epSheet !== null}
          heading={epSheet ? `Episode ${epSheet.episode}${epSheet.name ? ` · ${epSheet.name}` : ''}` : ''}
          items={epSheet ? episodeItems(epSheet) : []}
          onClose={() => setEpSheet(null)}
          onPick={(it) => it.kind === 'download' ? startDownload(it) : router.push({ pathname: '/leave', params: { id: title!.id, p: String(it.providerId), k: it.kind, e: it.episodeId ?? '', title: title!.name, provider: it.name, ep: it.episodeLabel ?? '' } })}
        />
        <ServiceSheet
          visible={sheet !== null}
          heading={sheet === 'download' ? 'Download from' : 'Watch from'}
          items={sheet ? sheetItems(sheet) : []}
          onClose={() => setSheet(null)}
          onPick={(it) => it.kind === 'download' ? startDownload(it) : router.push({ pathname: '/leave', params: { id: title!.id, p: String(it.providerId), k: it.kind, title: title!.name, provider: it.name } })}
        />
        {title.kind === 'tv' && <Episodes titleId={title.id} onOpen={setEpSheet} />}
        {providers.length > 0 && <Text style={styles.note}>{DOWNLOAD_NOTE}</Text>}
        {providers.length === 0 && <Text style={styles.muted}>No service is listed for this title yet.</Text>}
        {(title.cast_members ?? []).length > 0 && <CastCrew cast={title.cast_members ?? []} />}
      </Animated.View>

      <Rail label="For you" titles={forYou} />
    </Animated.ScrollView>
    </SafeAreaView>
  );
}

/** Stitch Cast & Crew: round photo, name and character, scrolled sideways. Data comes from TMDB via the website. */
function CastCrew({ cast }: { cast: CastMember[] }) {
  return (
    <View style={{ gap: 10 }}>
      <Text style={styles.sectionLabel}>Cast & Crew</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
        {cast.map((c, i) => (
          <View key={`${c.name}-${i}`} style={{ width: 84, alignItems: 'center', gap: 6 }}>
            {c.photo ? (
              <Image source={{ uri: c.photo }} style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.cardHigh }} />
            ) : (
              <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.cardHighest, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: colors.accent, fontSize: 22, fontWeight: '700' }}>{c.name.charAt(0).toUpperCase()}</Text>
              </View>
            )}
            <Text style={{ color: colors.text, fontSize: 12, fontWeight: '600', textAlign: 'center' }} numberOfLines={2}>{c.name}</Text>
            {c.character ? <Text style={{ color: colors.muted, fontSize: 11, textAlign: 'center' }} numberOfLines={1}>{c.character}</Text> : null}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function Episodes({ titleId, onOpen }: { titleId: string; onOpen: (ep: Episode) => void }) {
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

  return (
    <View style={{ gap: 12, marginTop: 6 }}>
      <View style={styles.rowBetween}>
        <Text style={styles.sectionLabel}>Episodes</Text>
        <Text style={styles.mono}>{shown.length} in season</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {seasons.map((s) => (
          <Pressable key={s} onPress={() => setSeason(s)} style={[styles.pill, s === season && styles.pillOn]} accessibilityRole="button">
            <Text style={[styles.pillText, s === season && styles.pillTextOn]}>Season {s}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {shown.map((e) => (
          <Pressable key={e.id} onPress={() => onOpen(e)} style={styles.epCard} accessibilityRole="button" accessibilityLabel={`Episode ${e.episode}${e.name ? `, ${e.name}` : ''}`}>
            <Text style={styles.epNum}>EP {String(e.episode).padStart(2, '0')}</Text>
            <Text style={styles.epSub} numberOfLines={1}>{e.name || 'Episode'}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 96, zIndex: 5 },
  topRow: { position: 'absolute', top: 0, left: 0, right: 0, height: 96, zIndex: 6, flexDirection: 'row', alignItems: 'flex-end', paddingBottom: 12, paddingHorizontal: 12, gap: 10 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  backText: { color: '#f2f2f2', fontSize: 26, marginTop: -3 },
  topTitle: { flex: 1, color: '#f2f2f2', fontSize: 17, fontWeight: '700' },
  sectionLabel: { color: colors.text, fontSize: 20, fontWeight: '700' },
  pillOn: { backgroundColor: colors.accent },
  pillTextOn: { color: colors.onAccent, fontWeight: '700' },
  mono: { color: colors.accent, fontSize: 12, fontVariant: ['tabular-nums'] },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  epCard: { width: 124, borderRadius: 14, padding: 12, gap: 4, backgroundColor: 'rgba(34,38,44,0.8)', borderWidth: 1, borderColor: 'rgba(44,49,58,0.6)' },
  epCardOn: { borderColor: colors.accent, backgroundColor: 'rgba(46,229,157,0.12)' },
  epNum: { color: colors.text, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  epSub: { color: colors.muted, fontSize: 13 },
  epDetail: { gap: 8 },
  epRow: { gap: 8, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.card },
  epName: { color: colors.text, fontSize: 17, fontWeight: '600' },
  wrap: { flex: 1, backgroundColor: colors.bg },
  hero: { width: '100%', height: 224, backgroundColor: colors.cardLow },
  body: { padding: 16, gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  name: { color: colors.text, fontSize: 30, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  rating: { color: colors.accent, fontSize: 12, fontVariant: ['tabular-nums'], marginTop: 8 },
  meta: { color: colors.muted, fontSize: 14, fontVariant: ['tabular-nums'] },
  synopsis: { color: colors.muted, fontSize: 16, lineHeight: 23 },
  utility: { flexDirection: 'row', gap: 8 },
  util: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12,
    borderRadius: 14, backgroundColor: 'rgba(34,38,44,0.75)', borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)',
  },
  utilOn: { borderColor: 'rgba(46,229,157,0.6)' },
  utilText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  pill: { backgroundColor: colors.card, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 },
  pillText: { color: colors.text, fontWeight: '600' },
  serviceBlock: { flexDirection: 'row', gap: 8 },
  serviceBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 13 },
  serviceText: { color: colors.onAccent, fontWeight: '700', fontSize: 16 },
  serviceBtnAlt: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: 'rgba(34,38,44,0.85)', borderRadius: 999, paddingVertical: 13, borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)' },
  serviceTextAlt: { color: colors.text, fontWeight: '600', fontSize: 16 },
  note: { color: colors.muted, fontSize: 13, marginTop: 4 },
  muted: { color: colors.muted, margin: 16 },
});
