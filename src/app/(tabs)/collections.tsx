import { useEffect, useState } from 'react';
import { Skeleton } from '../../components/Skeleton';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Rail } from '../../components/Rail';
import { fetchActiveCollections, fetchCollectionTitles, resolveLabel } from '../../lib/collections';
import { isConfigured } from '../../lib/config';
import { colors } from '../../lib/theme';
import { AdBanner } from '../../components/AdBanner';
import type { Title } from '../../lib/types';

export default function Collections() {
  const [rows, setRows] = useState<{ key: string; label: string; titles: Title[] }[] | null>(null);

  useEffect(() => {
    if (!isConfigured) { setRows([]); return; }
    fetchActiveCollections()
      .then((cols) => Promise.all(cols.map(async (c) => ({ key: `c${c.id}`, label: resolveLabel(c.label), titles: await fetchCollectionTitles(c).catch(() => [] as Title[]) }))))
      .then((all) => setRows(all.filter((r) => r.titles.length > 0)))
      .catch(() => setRows([]));
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingTop: 8, paddingBottom: 40 }}>
        <Text style={styles.title}>Collections</Text>
        {rows === null && (
          <View style={{ padding: 16, gap: 14 }}>
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} width="100%" height={92} />)}
          </View>
        )}
        {rows?.map((r, i) => (
          <View key={r.key}>
            <Rail label={r.label} titles={r.titles} />
            {i > 0 && i % 2 === 0 && <AdBanner />}
          </View>
        ))}
        {rows && rows.length === 0 && <Text style={styles.muted}>No collections are on right now.</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  title: { color: colors.text, fontSize: 26, fontWeight: '800', marginHorizontal: 16, marginBottom: 16 },
  muted: { color: colors.muted, marginHorizontal: 16 },
});
