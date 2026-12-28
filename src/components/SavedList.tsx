import { EmptyState } from './EmptyState';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import { Text } from './Text';

import { Image } from 'react-native';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { useSavedList, type ListKey } from '../lib/store';
import { colors } from '../lib/theme';
import { ui } from './ScreenHeader';
import { listFolderVideos } from '../lib/local';

/**
 * Stitch list rows: poster, title, kind and year, and a round action on the right.
 * Optional tabs (All, Movies, Series, Downloaded or Recent) and a count line, as in Stitch.
 */
export function SavedList({ listKey, empty, action = 'chevron', tabs, countLabel }: { listKey: ListKey; empty: string; action?: 'chevron' | 'play'; tabs?: string[]; countLabel?: string }) {
  const items = useSavedList(listKey);
  const [tab, setTab] = useState('All');
  const [downloaded, setDownloaded] = useState<string[]>([]);

  useEffect(() => {
    if (!tabs?.includes('Downloaded')) return;
    listFolderVideos().then((v) => setDownloaded(v.map((x) => x.filename.toLowerCase()))).catch(() => {});
  }, [tabs]);

  const visible = useMemo(() => {
    if (!items) return null;
    if (tab === 'Movies') return items.filter((i) => i.kind !== 'tv');
    if (tab === 'Series') return items.filter((i) => i.kind === 'tv');
    if (tab === 'Downloaded') return items.filter((i) => downloaded.some((f) => f.includes(i.name.toLowerCase())));
    if (tab === 'Recent') return [...items].reverse();
    return items;
  }, [items, tab, downloaded]);

  if (items === null || visible === null) return <Text style={ui.muted}>Loading…</Text>;

  const header = (
    <View style={{ gap: 12, paddingHorizontal: 16, paddingBottom: 12 }}>
      {countLabel ? <Text style={{ color: colors.accent, fontSize: 13, fontWeight: '600' }}>{`${items.length} ${countLabel}`}</Text> : null}
      {tabs ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8 }}>
          {tabs.map((t) => {
            const on = tab === t;
            return (
              <Pressable key={t} onPress={() => setTab(t)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: on ? colors.accent : colors.cardHigh, borderWidth: on ? 0 : 1, borderColor: 'rgba(44,49,58,0.6)' }}>
                <Text style={{ color: on ? colors.onAccent : colors.muted, fontSize: 13, fontWeight: '600' }}>{t}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );

  if (items.length === 0) return <>{header}<EmptyState title="Nothing here yet" text={empty} /></>;
  if (visible.length === 0) return <>{header}<Text style={ui.muted}>Nothing in {tab} yet.</Text></>;

  return (
    <FlatList
      data={visible}
      keyExtractor={(i) => i.id}
      ListHeaderComponent={header}
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120, gap: 12 }}
      renderItem={({ item }) => (
        <Pressable style={({ pressed }) => [ui.card, { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 10 }, pressed && { opacity: 0.8 }]} onPress={() => router.push(`/title/${item.id}`)} accessibilityRole="button">
          {item.poster_url ? <Image source={{ uri: item.poster_url }} style={{ width: 60, height: 90, borderRadius: 10, backgroundColor: colors.bg }} /> : <View style={{ width: 60, height: 90, borderRadius: 10, backgroundColor: colors.cardHighest }} />}
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }} numberOfLines={2}>{item.name}</Text>
            <Text style={ui.rowMuted}>{item.kind === 'tv' ? 'Series' : 'Film'}</Text>
          </View>
          <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardHighest }}>
            <MaterialIcons name={action === 'play' ? 'play-arrow' : 'chevron-right'} size={22} color={colors.text} />
          </View>
        </Pressable>
      )}
    />
  );
}
