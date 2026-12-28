import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';

import { Stack } from 'expo-router';
import { colors } from '../../lib/theme';

/** Likes and comments on your activity. Shows an empty state until the activity feed is connected. */
export default function Messages() {
  const [tab, setTab] = useState<'likes' | 'comments'>('likes');
  return (
    <View style={styles.wrap}>
      <Stack.Screen options={{ title: 'Messages' }} />
      <View style={styles.tabs}>
        {(['likes', 'comments'] as const).map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: tab === t }}>
            <Text style={[styles.tabText, tab === t && styles.tabTextOn]}>{t === 'likes' ? 'Likes' : 'Comments'}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.muted}>No {tab} yet.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, padding: 16 },
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  tab: { flex: 1, backgroundColor: colors.card, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  tabOn: { backgroundColor: colors.accent },
  tabText: { color: colors.muted, fontWeight: '600' },
  tabTextOn: { color: '#06140e' },
  muted: { color: colors.muted },
});
