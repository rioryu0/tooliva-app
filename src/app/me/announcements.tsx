import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text } from '../../components/Text';

import { Stack } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { colors } from '../../lib/theme';
import { ScreenHeader, ui } from '../../components/ScreenHeader';

/** The site-wide announcement set on the website. Shows nothing when it is blank. */
export default function Announcements() {
  const [text, setText] = useState<string | null>(null);
  const [seen, setSeen] = useState<string | null>(null);
  const SEEN_KEY = 'tooliva.seenAnnouncement';

  useEffect(() => {
    AsyncStorage.getItem(SEEN_KEY).then((v) => setSeen(v ?? '')).catch(() => setSeen(''));
  }, []);

  // Stitch "Mark all read": remembers the current announcement on this phone.
  const markRead = () => {
    if (!text) return;
    setSeen(text);
    AsyncStorage.setItem(SEEN_KEY, text).catch(() => {});
  };
  const unread = !!text && seen !== text;

  // Load once, then stay live: when the admin saves a new announcement it appears here straight away.
  useEffect(() => {
    supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'announcement')
      .maybeSingle()
      .then(({ data }) => setText((data?.value ?? '').trim()));

    const channel = supabase
      .channel('app-announcement')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings', filter: 'key=eq.announcement' }, (payload) => {
        const row = payload.new as { value?: string } | undefined;
        if (row && 'value' in row) setText((row.value ?? '').trim());
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <View style={ui.page}>
      <Stack.Screen options={{ title: 'Announcements', headerShown: false }} />
      <ScreenHeader title="Announcements" />
      <ScrollView contentContainerStyle={ui.content}>
        {text === null && <Text style={ui.muted}>Loading…</Text>}
        {text === '' && <Text style={ui.muted}>No announcements right now.</Text>}
        {text ? (
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            <Pressable onPress={markRead} disabled={!unread} accessibilityRole="button" accessibilityLabel="Mark all read" style={{ paddingVertical: 6, opacity: unread ? 1 : 0.5 }}>
              <Text style={{ color: colors.accent, fontSize: 14, fontWeight: '600' }}>{unread ? 'Mark all read' : 'All read'}</Text>
            </Pressable>
          </View>
        ) : null}
        {text ? (
          <View style={[ui.card, { padding: 16, gap: 8, borderColor: unread ? 'rgba(46,229,157,0.4)' : colors.line }]}>
            <Text style={{ color: unread ? colors.accent : colors.muted, fontWeight: '700', fontSize: 12, letterSpacing: 1, textTransform: 'uppercase' }}>{unread ? 'New' : 'Read'}</Text>
            <Text style={{ color: colors.text, fontSize: 15, lineHeight: 22 }}>{text}</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
