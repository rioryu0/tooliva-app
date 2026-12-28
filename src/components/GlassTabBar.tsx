import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { tap } from '../lib/haptics';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { colors } from '../lib/theme';

/**
 * Stitch bottom bar: two rounded glass pills (Home, Search on the left; Downloads, Me on the right)
 * with the Collections circle raised in the middle. Route order: index, search, collections, downloads, me.
 */
type Props = {
  state: { index: number; routes: { key: string; name: string }[] };
  descriptors: Record<string, { options: { title?: string } }>;
  navigateToTab: (routeKey: string) => void;
};

type IconName = keyof typeof MaterialIcons.glyphMap;

const ICONS: Record<string, IconName> = {
  index: 'home',
  search: 'search',
  collections: 'grid-view',
  downloads: 'download',
  me: 'person',
};

export function GlassTabBar({ state, descriptors, navigateToTab }: Props) {
  const centreIndex = 2;
  const left = state.routes.slice(0, centreIndex);
  const right = state.routes.slice(centreIndex + 1);
  const centre = state.routes[centreIndex];

  const renderTab = (route: { key: string; name: string }, index: number) => {
    const focused = state.index === index;
    const label = descriptors[route.key].options.title ?? route.name;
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
        <MaterialIcons name={ICONS[route.name] ?? 'circle'} size={21} color={focused ? colors.accent : colors.muted} />
        <Text style={[styles.label, focused && styles.labelOn]}>{label}</Text>
      </Pressable>
    );
  };

  const centreFocused = state.index === centreIndex;
  const centreLabel = descriptors[centre.key].options.title ?? centre.name;

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={styles.pill}>
          <BlurView intensity={70} tint="dark" style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(255,255,255,0.10)', 'rgba(16,18,21,0.82)']} style={StyleSheet.absoluteFill} />
          <View style={styles.pillRow}>{left.map((r, i) => renderTab(r, i))}</View>
        </View>

        <Pressable
          accessibilityRole="tab"
          accessibilityLabel={centreLabel}
          accessibilityState={{ selected: centreFocused }}
          onPress={() => {
            if (!centreFocused) {
              tap('select');
              navigateToTab(centre.key);
            }
          }}
          style={styles.centre}
        >
          <View style={[styles.circle, centreFocused && styles.circleOn]}>
            <MaterialIcons name="grid-view" size={22} color={centreFocused ? '#06140e' : colors.text} />
          </View>
          <Text style={[styles.label, centreFocused && styles.labelOn]}>{centreLabel}</Text>
        </Pressable>

        <View style={styles.pill}>
          <BlurView intensity={70} tint="dark" style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(255,255,255,0.10)', 'rgba(16,18,21,0.82)']} style={StyleSheet.absoluteFill} />
          <View style={styles.pillRow}>{right.map((r, i) => renderTab(r, i + centreIndex + 1))}</View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingBottom: 14, paddingTop: 6, backgroundColor: 'transparent' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: {
    flex: 1,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(16,18,21,0.6)',
  },
  pillRow: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  centre: { alignItems: 'center', gap: 2, marginTop: -14 },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  circleOn: { backgroundColor: colors.accent, borderColor: 'rgba(255,255,255,0.5)' },
  label: { color: colors.muted, fontSize: 11 },
  labelOn: { color: colors.text, fontWeight: '700' },
});
