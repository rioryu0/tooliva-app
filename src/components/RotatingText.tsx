import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';
import { Text } from './Text';

/** Shows one line from `items` at a time, sliding each new line up into place every few seconds. */
export function RotatingText({ items, style, interval = 3000 }: { items: string[]; style?: StyleProp<TextStyle>; interval?: number }) {
  const [index, setIndex] = useState(0);
  const y = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (items.length < 2) return;
    const timer = setInterval(() => {
      // Slide the current line up and out, swap to the next line, then slide it in from below.
      Animated.timing(y, { toValue: -14, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => {
        setIndex((i) => (i + 1) % items.length);
        y.setValue(14);
        Animated.timing(y, { toValue: 0, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
      });
    }, interval);
    return () => clearInterval(timer);
  }, [items, interval, y]);

  const label = items.length ? items[index % items.length] : '';
  return (
    <View style={styles.clip}>
      <Animated.View style={{ transform: [{ translateY: y }] }}>
        <Text style={style} numberOfLines={1}>{label}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden', flex: 1, justifyContent: 'center' },
});
