import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { signOut } from '../../lib/auth';
import { readList } from '../../lib/store';
import { colors } from '../../lib/theme';

type Row = { label: string; to: string; count?: number };

export default function Me() {
  const [email, setEmail] = useState<string | null>(null);
  const [userNumber, setUserNumber] = useState<string | null>(null);
  const [counts, setCounts] = useState({ myList: 0, myLikes: 0 });

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setEmail(data.session?.user.email ?? null);
      if (!data.session) return;
      const { data: p } = await supabase.from('profiles').select('user_number').eq('user_id', data.session.user.id).maybeSingle();
      setUserNumber(p?.user_number ?? null);
    });
  }, []);

  useFocusEffect(useCallback(() => {
    Promise.all([readList('myList'), readList('myLikes')]).then(([a, b]) => setCounts({ myList: a.length, myLikes: b.length }));
  }, []));

  const rows: Row[] = [
    { label: 'My List', to: '/me/my-list', count: counts.myList },
    { label: 'My Likes', to: '/me/my-likes', count: counts.myLikes },
    { label: 'Watch History', to: '/me/watch-history' },
    { label: 'Messages', to: '/me/messages' },
    { label: 'Request a title', to: '/me/request-title' },
    { label: 'Feedback', to: '/me/feedback' },
    { label: 'Transfer', to: '/share' },
    { label: 'Submit a title', to: '/me/submit-title' },
    { label: 'Announcements', to: '/me/announcements' },
    { label: 'Settings', to: '/me/settings' },
  ];

  async function onSignOut() {
    await signOut();
    setEmail(null);
    setUserNumber(null);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <Text style={styles.title}>Me</Text>
        <View style={styles.card}>
          <Text style={styles.name}>{email ? email.split('@')[0] : 'Guest'}</Text>
          {userNumber ? <Text style={styles.id}>ID: {userNumber}</Text> : <Text style={styles.muted}>Sign in to get your user ID.</Text>}
        </View>

        <View style={styles.card}>
          {rows.map((r) => (
            <Pressable key={r.to} style={styles.row} onPress={() => router.push(r.to as never)} accessibilityRole="button">
              <Text style={styles.rowText}>{r.label}</Text>
              <Text style={styles.count}>{r.count !== undefined ? `${r.count} ›` : '›'}</Text>
            </Pressable>
          ))}
          {email ? (
            <Pressable style={styles.row} onPress={() => Alert.alert('Sign out', 'Sign out of Tooliva?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: () => onSignOut() }])} accessibilityRole="button">
              <Text style={styles.rowText}>Sign out</Text>
            </Pressable>
          ) : (
            <Pressable style={styles.row} onPress={() => router.push('/me/sign-in' as never)} accessibilityRole="button">
              <Text style={styles.rowText}>Sign in</Text>
              <Text style={styles.count}>›</Text>
            </Pressable>
          )}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  title: { color: colors.text, fontSize: 26, fontWeight: '800', marginHorizontal: 16, marginTop: 8, marginBottom: 12 },
  card: { backgroundColor: colors.card, borderRadius: 14, marginHorizontal: 16, marginBottom: 14, overflow: 'hidden' },
  name: { color: colors.text, fontSize: 18, fontWeight: '700', padding: 16, paddingBottom: 4 },
  id: { color: colors.accent, padding: 16, paddingTop: 4, letterSpacing: 1.5, fontVariant: ['tabular-nums'] },
  muted: { color: colors.muted, padding: 16, paddingTop: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  rowText: { color: colors.text, fontSize: 16 },
  count: { color: colors.muted, fontSize: 15 },
});
