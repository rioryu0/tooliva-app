import { EmptyState } from './EmptyState';
import { FlatList, Pressable, View } from 'react-native';
import { Text } from './Text';

import { Image } from 'react-native';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { useSavedList, type ListKey } from '../lib/store';
import { colors } from '../lib/theme';
import { ui } from './ScreenHeader';

/** Stitch list rows: poster, title, kind and year, and a round action on the right. Empty state when nothing is saved. */
export function SavedList({ listKey, empty, action = 'chevron' }: { listKey: ListKey; empty: string; action?: 'chevron' | 'play' }) {
  const items = useSavedList(listKey);
  if (items === null) return <Text style={ui.muted}>Loading…</Text>;
  if (items.length === 0) return <EmptyState title="Nothing here yet" text={empty} />;
  return (
    <FlatList
      data={items}
      keyExtractor={(i) => i.id}
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120, gap: 12 }}
      renderItem={({ item }) => (
        <Pressable style={({ pressed }) => [ui.card, { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 10 }, pressed && { opacity: 0.8 }]} onPress={() => router.push(`/title/${item.id}`)} accessibilityRole="button">
          {item.poster_url ? <Image source={{ uri: item.poster_url }} style={{ width: 60, height: 90, borderRadius: 10, backgroundColor: colors.bg }} /> : <View style={{ width: 60, height: 90, borderRadius: 10, backgroundColor: colors.cardHighest }} />}
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }} numberOfLines={2}>{item.name}</Text>
            <Text style={ui.rowMuted}>{item.kind === 'tv' ? 'Series' : 'Film'}</Text>
          </View>
          <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardHighest }}>
            <MaterialIcons name={action === 'play' ? 'play-arrow' : 'chevron-right'} size={22} color={colors.text} />
          </View>
        </Pressable>
      )}
    />
  );
}
