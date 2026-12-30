import { Pressable, View } from 'react-native';
import { Text } from './Text';

import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { colors } from '../lib/theme';
import { ui } from './ScreenHeader';

/** Stitch empty state: a dashed card with a shaded emerald sphere, a headline, a line of help and a "Browse Titles" button. */
export function EmptyState({ title, text, action = 'Browse Titles' }: { title: string; text: string; action?: string }) {
  return (
    <View
      accessibilityLabel="Empty state"
      style={{
        marginHorizontal: 16,
        marginTop: 24,
        minHeight: 360,
        borderRadius: 18,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: colors.line,
        backgroundColor: 'rgba(21,24,28,0.6)',
        paddingHorizontal: 24,
        paddingVertical: 28,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
      }}
    >
      <Svg width={88} height={96} viewBox="0 0 88 96">
        <Defs>
          <RadialGradient id="emerald-sphere" cx="38%" cy="32%" r="65%" fx="34%" fy="28%">
            <Stop offset="0%" stopColor="#B9F6DC" />
            <Stop offset="26%" stopColor="#2EE59D" />
            <Stop offset="68%" stopColor="#0F9D6B" />
            <Stop offset="100%" stopColor="#081C15" />
          </RadialGradient>
          <RadialGradient id="sphere-shadow" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#081C15" stopOpacity="0.75" />
            <Stop offset="100%" stopColor="#081C15" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Ellipse cx="46" cy="84" rx="28" ry="8" fill="url(#sphere-shadow)" />
        <Circle cx="44" cy="44" r="36" fill="url(#emerald-sphere)" />
      </Svg>

      <View style={{ alignItems: 'center', gap: 8 }}>
        <Text style={{ color: colors.text, fontSize: 20, fontWeight: '600', textAlign: 'center' }}>{title}</Text>
        <Text style={[ui.muted, { textAlign: 'center', maxWidth: 260 }]}>{text}</Text>
      </View>

      <Pressable onPress={() => router.push('/' as never)} accessibilityRole="button" style={ui.primaryWrap}>
        <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[ui.primary, { paddingHorizontal: 32, paddingVertical: 10 }]}>
          <Text style={[ui.primaryText, { fontSize: 14 }]}>{action}</Text>
        </LinearGradient>
      </Pressable>
    </View>
  );
}
