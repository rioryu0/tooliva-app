import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { colors } from '../../lib/theme';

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
    <ScrollView style={styles.wrap} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Stack.Screen options={{ title: 'Announcements' }} />
      {text === null && <Text style={styles.muted}>Loading…</Text>}
      {text === '' && <Text style={styles.muted}>No announcements right now.</Text>}
      {text ? (
        <View style={styles.card}>
          <Text style={styles.tag}>New</Text>
          <Text style={styles.body}>{text}</Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 16, gap: 8 },
  tag: { color: colors.accent, fontWeight: '800', fontSize: 12 },
  body: { color: colors.text, fontSize: 15, lineHeight: 22 },
  muted: { color: colors.muted },
});
