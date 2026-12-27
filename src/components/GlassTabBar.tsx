import { BlurView } from 'expo-blur';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../lib/theme';

/** The five-tab bar: Home, Search, Collections, Downloads, Me. Glass look. */
type Props = {
  state: { index: number; routes: { key: string; name: string }[] };
  descriptors: Record<string, { options: { title?: string } }>;
  navigateToTab: (routeKey: string) => void;
};

export function GlassTabBar({ state, descriptors, navigateToTab }: Props) {
  return (
    <View style={styles.wrap}>
      <BlurView intensity={60} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={styles.row}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const label = descriptors[route.key].options.title ?? route.name;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              onPress={() => {
                if (!focused) navigateToTab(route.key);
              }}
              style={styles.tab}
            >
              <View style={[styles.dot, focused && styles.dotOn]} />
              <Text style={[styles.label, focused && styles.labelOn]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, backgroundColor: 'rgba(16,18,21,0.7)' },
  row: { flexDirection: 'row', paddingTop: 8, paddingBottom: 14 },
  tab: { flex: 1, alignItems: 'center', gap: 4 },
  dot: { width: 22, height: 4, borderRadius: 2, backgroundColor: 'transparent' },
  dotOn: { backgroundColor: colors.accent },
  label: { color: colors.muted, fontSize: 12 },
  labelOn: { color: colors.text, fontWeight: '700' },
});
