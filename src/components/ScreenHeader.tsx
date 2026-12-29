import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../lib/theme';

/** Stitch page header: round back button, headline title, optional action on the right. */
export function ScreenHeader({ title, right, onBack }: { title: string; right?: ReactNode; onBack?: () => void }) {
  // Keep the header clear of the phone's status bar (clock, battery).
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.row, { paddingTop: insets.top + 8 }]}>
      <View style={styles.left}>
        <Pressable style={styles.back} onPress={onBack ?? (() => router.back())} accessibilityRole="button" accessibilityLabel="Back" hitSlop={8}>
          <MaterialIcons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
      </View>
      {right}
    </View>
  );
}

/** Shared Stitch surfaces, used by the restyled screens. */
export const ui = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 120, gap: 20 },
  section: { color: colors.text, fontSize: 18, fontWeight: '600' },
  mono: { color: colors.accent, fontSize: 12, fontVariant: ['tabular-nums'] },
  card: { borderRadius: 18, overflow: 'hidden', backgroundColor: 'rgba(27,30,35,0.85)', borderWidth: 1, borderColor: 'rgba(44,49,58,0.6)' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  rowText: { color: colors.text, fontSize: 17 },
  rowMuted: { color: colors.muted, fontSize: 14 },
  muted: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  input: { backgroundColor: colors.cardLow, color: colors.text, borderRadius: 12, paddingHorizontal: 14, height: 52, fontSize: 17, borderWidth: 1, borderColor: 'rgba(44,49,58,0.8)' },
  label: { color: colors.muted, fontSize: 15, fontWeight: '600' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: 'rgba(44,49,58,0.6)' },
  chipOn: { backgroundColor: colors.accent, borderColor: 'transparent' },
  chipText: { color: colors.muted, fontSize: 15, fontWeight: '600' },
  chipTextOn: { color: colors.onAccent, fontWeight: '700' },
  primaryWrap: { borderRadius: 999, overflow: 'hidden' },
  primary: { alignItems: 'center', justifyContent: 'center', paddingVertical: 14 },
  primaryText: { color: colors.onAccent, fontWeight: '700', fontSize: 17 },
  error: { color: colors.danger, textAlign: 'center' },
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  left: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 },
  back: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: colors.line },
  title: { color: colors.text, fontSize: 24, fontWeight: '600', flexShrink: 1 },
});
