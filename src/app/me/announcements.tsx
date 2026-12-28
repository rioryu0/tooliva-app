import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '../../components/Text';

import { Stack } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { colors } from '../../lib/theme';
import { ScreenHeader, ui } from '../../components/ScreenHeader';

/** The site-wide announcement set on the website. Shows nothing when it is blank. */
export default function Announcements() {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'announcement')
      .maybeSingle()
      .then(({ data }) => setText((data?.value ?? '').trim()));
  }, []);

  return (
    <View style={ui.page}>
      <Stack.Screen options={{ title: 'Announcements', headerShown: false }} />
      <ScreenHeader title="Announcements" />
      <ScrollView contentContainerStyle={ui.content}>
        {text === null && <Text style={ui.muted}>Loading…</Text>}
        {text === '' && <Text style={ui.muted}>No announcements right now.</Text>}
        {text ? (
          <View style={[ui.card, { padding: 16, gap: 8, borderColor: 'rgba(46,229,157,0.4)' }]}>
            <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 12, letterSpacing: 1, textTransform: 'uppercase' }}>New</Text>
            <Text style={{ color: colors.text, fontSize: 15, lineHeight: 22 }}>{text}</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
