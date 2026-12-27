import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'react-native';
import { router } from 'expo-router';
import { useSavedList, type ListKey } from '../lib/store';
import { colors } from '../lib/theme';

/** A list of saved titles, newest first. Empty state is shown when nothing is saved. */
export function SavedList({ listKey, empty }: { listKey: ListKey; empty: string }) {
  const items = useSavedList(listKey);
  if (items === null) return <Text style={styles.muted}>Loading…</Text>;
  if (items.length === 0) return <Text style={styles.muted}>{empty}</Text>;
  return (
    <FlatList
      data={items}
      keyExtractor={(i) => i.id}
      renderItem={({ item }) => (
        <Pressable style={styles.row} onPress={() => router.push(`/title/${item.id}`)} accessibilityRole="button">
          {item.poster_url ? <Image source={{ uri: item.poster_url }} style={styles.img} /> : <View style={styles.img} />}
          <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 10 },
  img: { width: 56, height: 84, borderRadius: 6, backgroundColor: colors.card },
  name: { color: colors.text, fontSize: 16, flex: 1 },
  muted: { color: colors.muted, margin: 16 },
});
