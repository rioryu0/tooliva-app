import type { ReactNode } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { Poster } from './Poster';
import type { Title } from '../lib/types';
import { colors } from '../lib/theme';

/** A labelled row of posters that scrolls sideways. */
export function Rail({ label, titles, onAll, action }: { label: string; titles: Title[]; onAll?: () => void; action?: ReactNode }) {
  if (titles.length === 0) return null;
  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text style={styles.label}>{label}</Text>
        {action ? action : onAll ? (
          <Pressable onPress={onAll} accessibilityRole="button" accessibilityLabel={`All ${label}`} style={styles.all}>
            <Text style={styles.allText}>All</Text>
            <Text style={styles.allText}>›</Text>
          </Pressable>
        ) : null}
      </View>
      <FlatList
        horizontal
        data={titles}
        keyExtractor={(t) => t.id}
        renderItem={({ item }) => <Poster title={item} />}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 24 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 16, marginBottom: 12 },
  label: { color: colors.text, fontSize: 18, fontWeight: '700' },
  all: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  allText: { color: colors.accent, fontSize: 14, fontWeight: '600' },
  row: { paddingHorizontal: 16 },
});
