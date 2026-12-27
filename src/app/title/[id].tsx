import { useEffect, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Rail } from '../../components/Rail';
import { fetchPopular, fetchProviders, fetchTitle } from '../../lib/titles';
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

  useEffect(() => {
    if (!id) return;
    fetchTitle(id)
      .then(async (t) => {
        if (!t) { setError('This title is not available.'); return; }
        setTitle(t);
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
  if (!title) return <View style={styles.wrap}><Stack.Screen options={{ title: 'Title' }} /><Text style={styles.muted}>Loading…</Text></View>;

  const item = { id: title.id, name: title.name, poster_url: title.poster_url, kind: title.kind };

  async function onList() {
    setInList(await toggleInList('myList', item));
  }
  async function onLike() {
    setLiked(await toggleInList('myLikes', item));
  }

  function openService(p: Provider, kind: 'watch' | 'download') {
    // The website's leaving page makes the link, which expires after 30 minutes.
    Linking.openURL(`${SITE_URL}/watch/${title!.id}?p=${p.provider_id}&k=${kind}`);
  }

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={{ paddingBottom: 40 }}>
      <Stack.Screen options={{ title: title.name, headerShown: true, headerStyle: { backgroundColor: colors.bg }, headerTintColor: colors.text }} />
      {title.backdrop_url || title.poster_url ? <Image source={{ uri: title.backdrop_url ?? title.poster_url! }} style={styles.hero} /> : null}
      <View style={styles.body}>
        <Text style={styles.name}>{title.name}</Text>
        <Text style={styles.meta}>{[title.kind === 'tv' ? 'Series' : 'Film', title.release_year, title.rating ? `★ ${title.rating}` : null].filter(Boolean).join(' · ')}</Text>
        {title.synopsis ? <Text style={styles.synopsis}>{title.synopsis}</Text> : null}

        <View style={styles.actions}>
          <Pressable style={styles.pill} onPress={onList} accessibilityRole="button"><Text style={styles.pillText}>{inList ? 'In My List' : 'Add to list'}</Text></Pressable>
          <Pressable style={styles.pill} onPress={onLike} accessibilityRole="button"><Text style={styles.pillText}>{liked ? 'Liked' : 'Like'}</Text></Pressable>
        </View>

        {providers.map((p) => (
          <View key={p.provider_id} style={styles.serviceBlock}>
            <Pressable style={styles.serviceBtn} onPress={() => openService(p, 'watch')} accessibilityRole="button">
              <Text style={styles.serviceText}>Watch on {p.name}</Text>
            </Pressable>
            <Pressable style={styles.serviceBtnAlt} onPress={() => openService(p, 'download')} accessibilityRole="button">
              <Text style={styles.serviceTextAlt}>Download on {p.name}</Text>
            </Pressable>
          </View>
        ))}
        {providers.length > 0 && <Text style={styles.note}>{DOWNLOAD_NOTE}</Text>}
        {providers.length === 0 && <Text style={styles.muted}>No service is listed for this title yet.</Text>}
      </View>

      <Rail label="For you" titles={forYou} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
