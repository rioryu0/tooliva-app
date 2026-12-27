import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Grid } from '../../components/Grid';
import { fetchNewest, fetchPopular, searchTitles } from '../../lib/titles';
import { isConfigured } from '../../lib/config';
import { colors } from '../../lib/theme';
import type { Title } from '../../lib/types';

const ROTATE_MS = 3000;

/** Before typing: the For you picks. While typing: matches. The placeholder cycles through the newest titles. */
export default function Search() {
  const [q, setQ] = useState('');
  const [forYou, setForYou] = useState<Title[]>([]);
  const [results, setResults] = useState<Title[]>([]);
  const [newest, setNewest] = useState<Title[]>([]);
  const [hint, setHint] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isConfigured) return;
    fetchPopular(12).then(setForYou).catch(() => {});
    fetchNewest(8).then(setNewest).catch(() => {});
  }, []);

  useEffect(() => {
    if (newest.length < 2) return;
    const id = setInterval(() => setHint((h) => (h + 1) % newest.length), ROTATE_MS);
    return () => clearInterval(id);
  }, [newest]);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    const term = q.trim();
    if (term.length < 2) { setResults([]); return; }
    timer.current = setTimeout(() => {
      searchTitles(term).then(setResults).catch(() => setResults([]));
    }, 250);
  }, [q]);

  const typing = q.trim().length > 0;
  const placeholder = newest.length > 0 ? `Search ${newest[hint % newest.length].name}` : 'Search films and series';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.bar}>
        <TextInput
          style={styles.input}
          value={q}
          onChangeText={setQ}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel="Search films and series"
        />
        {q.length > 0 && (
          <Pressable onPress={() => setQ('')} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10} style={styles.clear}>
            <Text style={styles.clearText}>✕</Text>
          </Pressable>
        )}
      </View>
      {typing ? (
        <FlatList
          data={[{ k: 'r' }]}
          keyExtractor={(i) => i.k}
          renderItem={() => (
            <View style={{ paddingBottom: 40 }}>
              {results.length === 0 ? <Text style={styles.muted}>No matches yet.</Text> : <Grid titles={results} />}
            </View>
          )}
        />
      ) : (
        <FlatList
          data={[{ k: 'f' }]}
          keyExtractor={(i) => i.k}
          renderItem={() => (
            <View style={{ paddingBottom: 40 }}>
              <Text style={styles.label}>For you</Text>
              <Grid titles={forYou} />
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  clear: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginLeft: 6, backgroundColor: colors.card },
  clearText: { color: colors.text, fontSize: 14, fontWeight: '700' },
  safe: { flex: 1, backgroundColor: colors.bg },
  bar: { padding: 16, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, backgroundColor: colors.card, color: colors.text, borderRadius: 12, paddingHorizontal: 16, height: 46, fontSize: 16 },
  label: { color: colors.text, fontSize: 18, fontWeight: '700', marginLeft: 16, marginBottom: 12 },
  muted: { color: colors.muted, marginHorizontal: 16 },
});
