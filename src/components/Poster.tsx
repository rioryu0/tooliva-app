import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import Reanimated from 'react-native-reanimated';
import { router } from 'expo-router';
import { colors } from '../lib/theme';
import type { Title } from '../lib/types';

/** One title: poster and name. Tapping opens its page; the poster flies into the title page. */
export function Poster({ title, width = 120 }: { title: Title; width?: number }) {
  return (
    <Pressable style={[styles.wrap, { width }]} onPress={() => router.push(`/title/${title.id}`)} accessibilityRole="button" accessibilityLabel={title.name}>
      {title.poster_url ? (
        <Reanimated.View sharedTransitionTag={`poster-${title.id}`} style={{ width, height: width * 1.5, borderRadius: 8, overflow: 'hidden' }}>
          <Reanimated.Image source={{ uri: title.poster_url }} style={[styles.img, { width, height: width * 1.5 }]} />
        </Reanimated.View>
      ) : (
        <View style={[styles.img, styles.blank, { width, height: width * 1.5 }]} />
      )}
      <Text style={styles.name} numberOfLines={2}>{title.name}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  img: { borderRadius: 8, backgroundColor: colors.card },
  blank: { alignItems: 'center', justifyContent: 'center' },
  name: { color: colors.text, fontSize: 13 },
});
