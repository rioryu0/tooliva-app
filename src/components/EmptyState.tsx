import { Pressable, View } from 'react-native';
import { Text } from './Text';

import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../lib/theme';
import { ui } from './ScreenHeader';

/** Stitch empty state: a round icon, a headline, a line of help, and a gradient button that opens Search. */
export function EmptyState({ title, text, action = 'Explore Discovery' }: { title: string; text: string; action?: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 12, paddingHorizontal: 32, paddingTop: 64 }}>
      <View style={{ width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: colors.line }}>
        <MaterialIcons name="inbox" size={34} color={colors.accent} />
      </View>
      <Text style={{ color: colors.text, fontSize: 20, fontWeight: '600', textAlign: 'center' }}>{title}</Text>
      <Text style={[ui.muted, { textAlign: 'center' }]}>{text}</Text>
      <Pressable onPress={() => router.push('/search' as never)} accessibilityRole="button" style={[ui.primaryWrap, { marginTop: 8 }]}>
        <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[ui.primary, { paddingHorizontal: 26 }]}>
          <Text style={ui.primaryText}>{action}</Text>
        </LinearGradient>
      </Pressable>
    </View>
  );
}
