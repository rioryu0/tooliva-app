import { useEffect, useState, useCallback } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';

import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import { signOut } from '../../lib/auth';
import { useSavedList } from '../../lib/store';
import { colors } from '../../lib/theme';
import { LegalLines } from '../../components/LegalLines';

type Row = { label: string; icon: keyof typeof MaterialIcons.glyphMap; to: string };

/** Stitch Me: profile header with QR scan, Announcements card, Watch History strip, then grouped rows. */
export default function Me() {
  const [email, setEmail] = useState<string | null>(null);
  const [userNumber, setUserNumber] = useState<string | null>(null);
  const history = useSavedList('history');
  const [announcement, setAnnouncement] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'announcement')
      .maybeSingle()
      .then(({ data }) => setAnnouncement((data?.value ?? '').trim() || null));
  }, []);

  // Re-read the account every time this screen is shown, and whenever the user signs in or out.
  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        const { data } = await supabase.auth.getSession();
        setEmail(data.session?.user.email ?? null);
        if (!data.session) { setUserNumber(null); return; }
        const { data: p } = await supabase.from('profiles').select('user_number').eq('user_id', data.session.user.id).maybeSingle();
        setUserNumber(p?.user_number ?? null);
      };
      load();
      const { data: sub } = supabase.auth.onAuthStateChange(() => { load(); });
      return () => { sub.subscription.unsubscribe(); };
    }, []),
  );

  const group1: Row[] = [
    { label: 'My List', icon: 'bookmark', to: '/me/my-list' },
    { label: 'My Likes', icon: 'favorite', to: '/me/my-likes' },
    { label: 'Submit a title', icon: 'upload-file', to: '/me/submit-title' },
  ];
  const group2: Row[] = [
    { label: 'Request a title', icon: 'playlist-add', to: '/me/request-title' },
    { label: 'Settings', icon: 'settings', to: '/me/settings' },
    { label: 'Feedback', icon: 'feedback', to: '/me/feedback' },
  ];

  const onSignOut = useCallback(async () => {
    await signOut();
    setEmail(null);
    setUserNumber(null);
  }, []);

  const initial = email ? email.charAt(0).toUpperCase() : 'G';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Compact profile header. */}
        <View style={styles.header}>
          <View style={styles.profile}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initial}</Text>
            </View>
            <View style={{ minWidth: 0, gap: 4, flexShrink: 1 }}>
              <Text style={styles.name} numberOfLines={1}>{email ? email.split('@')[0] : 'Guest'}</Text>
              <Text style={styles.mono}>{userNumber ? `ID: ${userNumber}` : 'Sign in to get your ID'}</Text>
            </View>
          </View>
          <Pressable style={styles.scan} onPress={() => router.push('/share/scan')} accessibilityRole="button" accessibilityLabel="Scan QR code">
            <MaterialIcons name="qr-code-scanner" size={20} color={colors.text} />
          </Pressable>
        </View>

        {/* Announcements card. */}
        <Pressable style={styles.announce} onPress={() => router.push('/me/announcements')} accessibilityRole="button">
          <View style={{ flex: 1, gap: 4 }}>
            <View style={styles.rowGap}>
              <MaterialIcons name="campaign" size={18} color={colors.accent} />
              <Text style={styles.subhead}>Announcements</Text>
            </View>
            <Text style={styles.muted} numberOfLines={3}>{announcement ?? "See what's new in MusePlay."}</Text>
          </View>
          <MaterialIcons name="chevron-right" size={20} color={colors.muted} />
        </Pressable>

        {/* Watch history strip. */}
        <View style={{ gap: 12 }}>
          <View style={styles.rowBetween}>
            <Text style={styles.subhead}>Watch History</Text>
            <Pressable onPress={() => router.push('/me/watch-history')} style={styles.rowGap} accessibilityRole="button">
              <Text style={styles.muted}>All</Text>
              <MaterialIcons name="chevron-right" size={16} color={colors.muted} />
            </Pressable>
          </View>
          {history && history.length === 0 && <Text style={styles.muted}>Nothing watched yet.</Text>}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {(history ?? []).slice(0, 10).map((t) => (
              <Pressable key={t.id} style={styles.histCard} onPress={() => router.push(`/title/${t.id}`)} accessibilityRole="button" accessibilityLabel={t.name}>
                {t.poster_url ? <Image source={{ uri: t.poster_url }} style={styles.histImg} /> : <View style={[styles.histImg, { backgroundColor: colors.cardHigh }]} />}
                <Text style={styles.histName} numberOfLines={1}>{t.name}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Grouped list rows. */}
        <View style={styles.group}>
          {group1.map((r) => <GroupRow key={r.to} row={r} />)}
        </View>
        <View style={styles.group}>
          {group2.map((r) => <GroupRow key={r.to} row={r} />)}
          {email ? (
            <Pressable style={styles.groupRow} onPress={() => Alert.alert('Sign out', 'Sign out of MusePlay?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: () => onSignOut() }])} accessibilityRole="button">
              <View style={styles.rowGap}>
                <MaterialIcons name="logout" size={20} color={colors.danger} />
                <Text style={[styles.groupText, { color: colors.danger }]}>Sign out</Text>
              </View>
            </Pressable>
          ) : (
            <Pressable style={styles.groupRow} onPress={() => router.push('/me/sign-in')} accessibilityRole="button">
              <View style={styles.rowGap}>
                <MaterialIcons name="login" size={20} color={colors.accent} />
                <Text style={styles.groupText}>Sign in</Text>
              </View>
              <MaterialIcons name="chevron-right" size={18} color={colors.muted} />
            </Pressable>
          )}
        </View>
        <LegalLines />
        <View style={{ height: 120 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function GroupRow({ row }: { row: Row }) {
  return (
    <Pressable style={styles.groupRow} onPress={() => router.push(row.to as never)} accessibilityRole="button">
      <View style={styles.rowGap}>
        <MaterialIcons name={row.icon} size={20} color={colors.accent} />
        <Text style={styles.groupText}>{row.label}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={18} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 16, paddingTop: 12, gap: 24 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: 'rgba(46,229,157,0.6)' },
  avatarText: { color: colors.accent, fontSize: 22, fontWeight: '700' },
  name: { color: colors.text, fontSize: 22, fontWeight: '600' },
  mono: { color: colors.muted, fontSize: 12, fontVariant: ['tabular-nums'] },
  scan: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: colors.line },
  announce: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18,
    backgroundColor: 'rgba(27,30,35,0.85)', borderWidth: 1, borderColor: 'rgba(46,229,157,0.4)',
  },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  subhead: { color: colors.text, fontSize: 16, fontWeight: '600' },
  muted: { color: colors.muted, fontSize: 13 },
  histCard: { width: 160, gap: 6 },
  histImg: { width: 160, height: 96, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(44,49,58,0.6)' },
  histName: { color: colors.text, fontSize: 13, fontWeight: '600' },
  group: { borderRadius: 18, overflow: 'hidden', backgroundColor: 'rgba(27,30,35,0.85)', borderWidth: 1, borderColor: 'rgba(44,49,58,0.6)' },
  groupRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  groupText: { color: colors.text, fontSize: 15 },
});
