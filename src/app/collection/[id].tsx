import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Poster } from '../../components/Poster';
import { fetchActiveCollections, fetchCollectionTitles, resolveLabel } from '../../lib/collections';
import { colors } from '../../lib/theme';
import type { Title } from '../../lib/types';

/** One collection, with every title in it as posters. Opened from the Collections cards. */
export default function CollectionPage() {
  const { id, label } = useLocalSearchParams<{ id: string; label?: string }>();
  const [titles, setTitles] = useState<Title[] | null>(null);
  const [name, setName] = useState(label ?? 'Collection');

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

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.head}>
        <Pressable style={styles.back} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back">
          <MaterialIcons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>{name}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.grid}>
        {titles === null && <Text style={styles.muted}>Loading…</Text>}
        {titles && titles.length === 0 && <Text style={styles.muted}>No titles in this collection yet.</Text>}
        {(titles ?? []).map((t) => <Poster key={t.id} title={t} width={108} />)}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  back: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  title: { flex: 1, color: colors.text, fontSize: 22, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 16, paddingTop: 8 },
  muted: { color: colors.muted, marginTop: 8 },
});
