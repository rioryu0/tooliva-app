import { FlatList, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { Poster } from './Poster';
import type { Title } from '../lib/types';
import { colors } from '../lib/theme';

/** A labelled row of posters that scrolls sideways. */
export function Rail({ label, titles }: { label: string; titles: Title[] }) {
  if (titles.length === 0) return null;
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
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
  label: { color: colors.text, fontSize: 18, fontWeight: '700', marginLeft: 16, marginBottom: 12 },
  row: { paddingHorizontal: 16 },
});
