import { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { tap } from '../lib/haptics';
import { colors } from '../lib/theme';

export type SheetItem = { key: string; label: string; detail: string | null; providerId: number; kind: 'watch' | 'download'; name: string; episodeId?: string; episodeLabel?: string };

/** Half-screen panel that slides up from the bottom. The screen behind dims to a vignette. Each row opens the in-app leaving page first. */
export function ServiceSheet({ visible, heading, items, onClose, onPick }: { visible: boolean; heading: string; items: SheetItem[]; onClose: () => void; onPick: (item: SheetItem) => void }) {
  const slide = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      tap('light');
      Animated.spring(slide, { toValue: 1, useNativeDriver: true, damping: 18, stiffness: 200, mass: 0.9 }).start();
    } else {
      Animated.timing(slide, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => setMounted(false));
    }
  }, [visible, slide]);

  const panelY = slide.interpolate({ inputRange: [0, 1], outputRange: [420, 0] });

  return (
    <Modal transparent visible={mounted} animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: slide }]}>
        <LinearGradient colors={['rgba(0,0,0,0.15)', 'rgba(0,0,0,0.6)', 'rgba(0,0,0,0.9)']} style={StyleSheet.absoluteFill} />
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
      </Animated.View>

      <Animated.View style={[styles.panel, { transform: [{ translateY: panelY }] }]}>
        <BlurView intensity={70} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={styles.highlight} />
        <View style={styles.handle} />
        <Text style={styles.heading}>{heading}</Text>
        {items.length === 0 && <Text style={styles.muted}>No service is listed yet.</Text>}
        {items.map((it) => (
          <Pressable
            key={it.key}
            style={styles.row}
            accessibilityRole="button"
            onPress={() => {
              tap('medium');
              onClose();
              onPick(it);
            }}
          >
            <Text style={styles.rowText}>{it.label}</Text>
            {it.detail ? <Text style={styles.detail}>{it.detail}</Text> : null}
          </Pressable>
        ))}
        <Text style={styles.note}>Each service opens in its own page or app. MusePlay doesn't host, stream or download any video.</Text>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '60%', paddingHorizontal: 18, paddingTop: 10, paddingBottom: 28,
    borderTopLeftRadius: 26, borderTopRightRadius: 26, overflow: 'hidden', backgroundColor: 'rgba(27,30,35,0.82)', gap: 10,
  },
  highlight: { position: 'absolute', top: 0, left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.28)' },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)', marginBottom: 4 },
  heading: { color: colors.text, fontSize: 18, fontWeight: '800' },
  row: { backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 16, paddingVertical: 14, paddingHorizontal: 16, gap: 2 },
  rowText: { color: colors.text, fontWeight: '700', fontSize: 16 },
  detail: { color: colors.muted, fontSize: 12 },
  note: { color: colors.muted, fontSize: 11, marginTop: 4 },
  muted: { color: colors.muted },
});
