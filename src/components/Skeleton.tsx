import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, type DimensionValue, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../lib/theme';

/** A grey placeholder with a light shimmer that moves across it. Shown while content loads. */
export function Skeleton({ width, height, radius = 12, style }: { width?: DimensionValue; height: number; radius?: number; style?: ViewStyle }) {
  const shift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(Animated.timing(shift, { toValue: 1, duration: 1100, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [shift]);

  return (
    <View style={[{ width, height, borderRadius: radius, backgroundColor: colors.card, overflow: 'hidden' }, style]}>
      <Animated.View
        style={[StyleSheet.absoluteFill, { transform: [{ translateX: shift.interpolate({ inputRange: [0, 1], outputRange: [-420, 420] }) }] }]}
      >
        <LinearGradient colors={['transparent', 'rgba(255,255,255,0.08)', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}
