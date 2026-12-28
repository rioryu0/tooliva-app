import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../lib/theme';

/** The shared Stitch sign-in card: back button, step indicator, headline, body, then the screen's own content. */
export function AuthCard({
  steps,
  current,
  headline,
  body,
  onBack,
  children,
}: {
  steps: string[];
  current: number;
  headline: string;
  body: string;
  onBack: () => void;
  children: ReactNode;
}) {
  return (
    <View style={styles.wrap}>
      <View style={styles.topBar}>
        <Pressable style={styles.back} onPress={onBack} accessibilityRole="button" accessibilityLabel="Back">
          <MaterialIcons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
      </View>
      <View style={styles.card}>
        <View style={styles.steps}>
          {steps.map((s, i) => (
            <View key={s} style={styles.stepRow}>
              <View style={[styles.dot, i === current ? styles.dotOn : styles.dotOff]} />
              <Text style={[styles.stepText, i === current && styles.stepTextOn]}>{s}</Text>
            </View>
          ))}
        </View>
        <View style={{ gap: 4 }}>
          <Text style={styles.headline}>{headline}</Text>
          <Text style={styles.body}>{body}</Text>
        </View>
        {children}
      </View>
    </View>
  );
}

export const authStyles = StyleSheet.create({
  label: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  input: { backgroundColor: colors.cardLow, color: colors.text, borderRadius: 12, paddingHorizontal: 14, height: 48, fontSize: 15, borderWidth: 1, borderColor: 'rgba(46,229,157,0.6)' },
  passRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardLow, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(46,229,157,0.6)', paddingRight: 14 },
  primaryWrap: { borderRadius: 999, overflow: 'hidden' },
  primary: { alignItems: 'center', justifyContent: 'center', paddingVertical: 14 },
  primaryText: { color: colors.onAccent, fontWeight: '700', fontSize: 15 },
  link: { color: colors.accent, fontSize: 13, textDecorationLine: 'underline', textAlign: 'center' },
  error: { color: colors.danger, textAlign: 'center' },
  note: { color: colors.muted, textAlign: 'center' },
});

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 48 },
  topBar: { paddingBottom: 16 },
  back: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: colors.line },
  card: {
    flex: 1, justifyContent: 'center', gap: 18, padding: 22, borderRadius: 24, maxHeight: 560, marginBottom: 40,
    backgroundColor: 'rgba(27,30,35,0.9)', borderWidth: 1, borderColor: 'rgba(44,49,58,0.8)',
  },
  steps: { flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotOn: { backgroundColor: colors.accent },
  dotOff: { backgroundColor: colors.line },
  stepText: { color: colors.muted, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase' },
  stepTextOn: { color: colors.text },
  headline: { color: colors.text, fontSize: 22, fontWeight: '600' },
  body: { color: colors.muted, fontSize: 14 },
});
