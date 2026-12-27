import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { tap } from '../lib/haptics';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../lib/theme';

/** The five-tab bar: Home, Search, Collections (raised centre circle), Downloads, Me. Glass look with a light edge. */
type Props = {
  state: { index: number; routes: { key: string; name: string }[] };
  descriptors: Record<string, { options: { title?: string } }>;
  navigateToTab: (routeKey: string) => void;
};

const ICONS: Record<string, string> = { index: '⌂', search: '⌕', collections: '❖', downloads: '⇩', me: '◉' };

export function GlassTabBar({ state, descriptors, navigateToTab }: Props) {
  const centre = Math.floor(state.routes.length / 2);
  return (
    <View style={styles.wrap}>
      <BlurView intensity={70} tint="dark" style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(255,255,255,0.12)', 'rgba(16,18,21,0.78)']} style={StyleSheet.absoluteFill} />
      <View style={styles.highlight} />
      <View style={styles.row}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const label = descriptors[route.key].options.title ?? route.name;
          const isCentre = index === centre;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: focused }}
              onPress={() => {
                if (!focused) {
                  tap('select');
                  navigateToTab(route.key);
                }
              }}
              style={styles.tab}
            >
              {isCentre ? (
                <View style={[styles.circle, focused && styles.circleOn]}>
                  <Text style={[styles.circleIcon, focused && styles.circleIconOn]}>{ICONS[route.name] ?? '•'}</Text>
                </View>
              ) : (
                <Text style={[styles.icon, focused && styles.iconOn]}>{ICONS[route.name] ?? '•'}</Text>
              )}
              <Text style={[styles.label, focused && styles.labelOn]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'visible', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.14)', backgroundColor: 'rgba(16,18,21,0.6)' },
  highlight: { position: 'absolute', top: 0, left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.22)' },
  row: { flexDirection: 'row', paddingTop: 8, paddingBottom: 14 },
  tab: { flex: 1, alignItems: 'center', gap: 3 },
  icon: { color: colors.muted, fontSize: 18 },
  iconOn: { color: colors.accent },
  circle: {
    width: 58, height: 58, borderRadius: 29, marginTop: -26, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)',
    shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8,
  },
  circleOn: { backgroundColor: colors.accent, borderColor: 'rgba(255,255,255,0.5)' },
  circleIcon: { color: colors.text, fontSize: 22 },
  circleIconOn: { color: '#06140e' },
  label: { color: colors.muted, fontSize: 12 },
  labelOn: { color: colors.text, fontWeight: '700' },
});
