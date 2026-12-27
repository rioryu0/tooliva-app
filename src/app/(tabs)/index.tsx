import { useEffect, useState } from 'react';
import { Skeleton } from '../../components/Skeleton';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Rail } from '../../components/Rail';
import { fetchPopular } from '../../lib/titles';
import { fetchActiveCollections, fetchCollectionTitles, resolveLabel } from '../../lib/collections';
import { isConfigured } from '../../lib/config';
import { colors } from '../../lib/theme';
import { AdBanner } from '../../components/AdBanner';
import type { Title } from '../../lib/types';

type Row = { key: string; label: string; titles: Title[] };

export default function Home() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');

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

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Home</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {rows === null && (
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
        {rows?.map((r, i) => (
          <View key={r.key}>
            <Rail label={r.label} titles={r.titles} />
            {i > 0 && i % 2 === 0 && <AdBanner />}
          </View>
        ))}
        {rows && rows.length === 0 && !error && <Text style={styles.muted}>Nothing here yet.</Text>}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { paddingTop: 8 },
  title: { color: colors.text, fontSize: 26, fontWeight: '800', marginHorizontal: 16, marginBottom: 16 },
  muted: { color: colors.muted, marginHorizontal: 16 },
  error: { color: colors.danger, marginHorizontal: 16, marginBottom: 12 },
});
