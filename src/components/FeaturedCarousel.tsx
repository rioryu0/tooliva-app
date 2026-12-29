import { useEffect, useRef, useState } from 'react';
import { Dimensions, FlatList, Image, Pressable, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { Text } from './Text';
import { colors } from '../lib/theme';
import type { Title } from '../lib/types';

const GAP = 12;
const SIDE = 16;
const CARD_W = Dimensions.get('window').width - SIDE * 2 - 28; // leaves a slice of the next card showing
const CARD_H = 200;
const STEP = CARD_W + GAP;

/** Featured titles you can swipe, that move on by themselves every 5 seconds. */
export function FeaturedCarousel({ titles, interval = 5000 }: { titles: Title[]; interval?: number }) {
  const list = useRef<FlatList<Title>>(null);
  const [index, setIndex] = useState(0);

  // Move on by itself. Swiping by hand also updates the index (see onMomentumScrollEnd).
  useEffect(() => {
    if (titles.length < 2) return;
    const timer = setInterval(() => {
      setIndex((i) => {
        const next = (i + 1) % titles.length;
        list.current?.scrollToIndex({ index: next, animated: true });
        return next;
      });
    }, interval);
    return () => clearInterval(timer);
  }, [titles.length, interval]);

  function onMomentumScrollEnd(e: NativeSyntheticEvent<NativeScrollEvent>) {
    setIndex(Math.round(e.nativeEvent.contentOffset.x / STEP));
  }

  if (titles.length === 0) return null;

  return (
    <View style={styles.wrap}>
      <FlatList
        ref={list}
        horizontal
        data={titles}
        keyExtractor={(t) => t.id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={STEP}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: SIDE }}
        ItemSeparatorComponent={() => <View style={{ width: GAP }} />}
        onMomentumScrollEnd={onMomentumScrollEnd}
        getItemLayout={(_, i) => ({ length: STEP, offset: STEP * i, index: i })}
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => router.push(`/title/${item.id}`)} accessibilityRole="button" accessibilityLabel={`Play ${item.name}`}>
            {item.backdrop_url || item.poster_url ? (
              <Image source={{ uri: item.backdrop_url ?? item.poster_url ?? undefined }} style={StyleSheet.absoluteFill} />
            ) : null}
            <View style={styles.shade} />
            <View style={styles.copy}>
              <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.meta} numberOfLines={1}>{[item.release_year, item.kind === 'tv' ? 'Series' : 'Film'].filter(Boolean).join(' · ')}</Text>
              <View style={styles.play}>
                <MaterialIcons name="play-arrow" size={18} color="#06140e" />
                <Text style={styles.playText}>Play</Text>
              </View>
            </View>
          </Pressable>
        )}
      />
      <View style={styles.dots}>
        {titles.map((t, i) => (
          <View key={t.id} style={[styles.dot, i === index && styles.dotOn]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 16 },
  card: { width: CARD_W, height: CARD_H, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.cardHigh },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(8,10,14,0.45)' },
  copy: { flex: 1, justifyContent: 'flex-end', padding: 16, gap: 4 },
  name: { color: '#fff', fontSize: 22, fontWeight: '700' },
  meta: { color: 'rgba(255,255,255,0.8)', fontSize: 13 },
  play: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4, marginTop: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.accent },
  playText: { color: '#06140e', fontWeight: '700', fontSize: 14 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)' },
  dotOn: { backgroundColor: colors.accent, width: 16 },
});
