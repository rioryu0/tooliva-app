import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, View } from 'react-native';
import { Text } from '../../components/Text';

import { Stack, router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { LegalLines } from '../../components/LegalLines';
import { ScreenHeader, ui } from '../../components/ScreenHeader';
import { SITE_URL } from '../../lib/config';
import { colors } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import { signOut } from '../../lib/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getReceiveDir, folderName } from '../../lib/received';
import { requestNotifications } from '../../lib/notify';
import { HAPTICS_KEY } from '../../lib/haptics';
import { writeList } from '../../lib/store';
import { openExternal } from '../../lib/open';

const NOTIFY_KEY = 'tooliva.notifications';

/** Stitch Settings: header, sections of rows with switches and links, legal lines at the bottom. */
export default function Settings() {
  const [notify, setNotify] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [receiveDir, setReceiveDirState] = useState<string | null>(null);
  const [haptics, setHaptics] = useState(true);
  const [cleared, setCleared] = useState(false);
  const [newsletterOn, setNewsletterOn] = useState(true);
  const [promoOn, setPromoOn] = useState(true);

  useEffect(() => {
    getReceiveDir().then(setReceiveDirState);
    AsyncStorage.getItem(NOTIFY_KEY).then((v) => v !== null && setNotify(v === 'on'));
    AsyncStorage.getItem(HAPTICS_KEY).then((v) => setHaptics(v !== 'off'));
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    supabase.rpc('get_my_email_prefs').then(({ data }) => {
      const row = Array.isArray(data) ? data[0] : null;
      if (row) {
        setNewsletterOn(!row.newsletter_out);
        setPromoOn(!row.promo_out);
      }
    });
  }, []);

  async function saveEmailPrefs(newsletter: boolean, promo: boolean) {
    const { error } = await supabase.rpc('set_my_email_prefs', { p_newsletter_out: !newsletter, p_promo_out: !promo });
    if (error) Alert.alert('Could not save', 'Please try again.');
  }

  async function toggleNewsletter(v: boolean) {
    setNewsletterOn(v);
    await saveEmailPrefs(v, promoOn);
  }

  async function togglePromo(v: boolean) {
    setPromoOn(v);
    await saveEmailPrefs(newsletterOn, v);
  }

  async function toggleNotify(v: boolean) {
    setNotify(v);
    AsyncStorage.setItem(NOTIFY_KEY, v ? 'on' : 'off');
    if (v) await requestNotifications().catch(() => false);
  }

  async function toggleHaptics(v: boolean) {
    setHaptics(v);
    AsyncStorage.setItem(HAPTICS_KEY, v ? 'on' : 'off');
  }

  async function clearHistory() {
    await writeList('history', []);
    setCleared(true);
  }

  const switchColors = { trackColor: { false: colors.cardHighest, true: colors.accent }, thumbColor: colors.text };

  return (
    <View style={ui.page}>
      <Stack.Screen options={{ title: 'Settings', headerShown: false }} />
      <ScreenHeader title="Settings" />
      <ScrollView contentContainerStyle={ui.content}>
        <View style={{ gap: 10 }}>
          <Text style={ui.label}>Your app</Text>
          <View style={ui.card}>
            <View style={ui.row}>
              <Text style={ui.rowText}>Notifications</Text>
              <Switch value={notify} onValueChange={toggleNotify} {...switchColors} />
            </View>
            <View style={[ui.row, { borderBottomWidth: 0 }]}>
              <Text style={ui.rowText}>Vibrate on taps</Text>
              <Switch value={haptics} onValueChange={toggleHaptics} {...switchColors} />
            </View>
          </View>
        </View>

        {signedIn && (
          <View style={{ gap: 10 }}>
            <Text style={ui.label}>Emails</Text>
            <View style={ui.card}>
              <View style={ui.row}>
                <Text style={ui.rowText}>Weekly newsletter</Text>
                <Switch value={newsletterOn} onValueChange={toggleNewsletter} {...switchColors} />
              </View>
              <View style={[ui.row, { borderBottomWidth: 0 }]}>
                <Text style={ui.rowText}>Promotions</Text>
                <Switch value={promoOn} onValueChange={togglePromo} {...switchColors} />
              </View>
            </View>
          </View>
        )}

        <View style={{ gap: 10 }}>
          <Text style={ui.label}>History</Text>
          <View style={ui.card}>
            <Pressable style={[ui.row, { borderBottomWidth: 0 }]} onPress={clearHistory} accessibilityRole="button">
              <Text style={[ui.rowText, { color: colors.danger }]}>{cleared ? 'Watch history cleared' : 'Clear watch history'}</Text>
            </Pressable>
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={ui.label}>Videos you receive</Text>
          <View style={ui.card}>
            <View style={[ui.row, { borderBottomWidth: 0 }]}>
              <Text style={ui.rowText}>Save to</Text>
              <Text style={ui.rowMuted}>{receiveDir ? `MusePlay / ${folderName(receiveDir)}` : 'Set up the download folder first'}</Text>
            </View>
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={ui.label}>Downloads</Text>
          <View style={ui.card}>
            <View style={[ui.row, { borderBottomWidth: 0 }]}>
              <Text style={ui.rowText}>Download folder</Text>
              <Text style={ui.rowMuted}>Automatic</Text>
            </View>
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={ui.label}>About</Text>
          <View style={ui.card}>
            <Pressable style={ui.row} onPress={() => router.push('/me/about')} accessibilityRole="link">
              <Text style={ui.rowText}>About MusePlay</Text>
              <MaterialIcons name="chevron-right" size={18} color={colors.muted} />
            </Pressable>
            <Pressable style={ui.row} onPress={() => router.push('/me/advertise')} accessibilityRole="link">
              <Text style={ui.rowText}>Advertise with us</Text>
              <MaterialIcons name="chevron-right" size={18} color={colors.muted} />
            </Pressable>
            <Pressable style={ui.row} onPress={() => router.push('/me/legal/privacy')} accessibilityRole="link">
              <Text style={ui.rowText}>Privacy policy</Text>
              <MaterialIcons name="chevron-right" size={18} color={colors.muted} />
            </Pressable>
            <Pressable style={ui.row} onPress={() => router.push('/me/legal/terms')} accessibilityRole="link">
              <Text style={ui.rowText}>Terms</Text>
              <MaterialIcons name="chevron-right" size={18} color={colors.muted} />
            </Pressable>
            <Pressable style={ui.row} onPress={() => router.push('/me/legal/copyright')} accessibilityRole="link">
              <Text style={ui.rowText}>Copyright</Text>
              <MaterialIcons name="chevron-right" size={18} color={colors.muted} />
            </Pressable>
            <Pressable style={[ui.row, { borderBottomWidth: 0 }]} onPress={() => router.push('/me/legal/contact')} accessibilityRole="link">
              <Text style={ui.rowText}>Contact</Text>
              <MaterialIcons name="chevron-right" size={18} color={colors.muted} />
            </Pressable>
          </View>
          <LegalLines />
        </View>

        {signedIn && (
          <View style={ui.card}>
            <Pressable style={[ui.row, { borderBottomWidth: 0 }]} onPress={() => Alert.alert('Log out?', 'You will need to sign in again to use your account.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Log out', style: 'destructive', onPress: () => signOut().then(() => setSignedIn(false)) }])} accessibilityRole="button">
              <Text style={[ui.rowText, { color: colors.danger }]}>Log out</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function Link({ label, url, last }: { label: string; url: string; last?: boolean }) {
  return (
    <Pressable style={[ui.row, last && { borderBottomWidth: 0 }]} onPress={() => openExternal(url)} accessibilityRole="link">
      <Text style={ui.rowText}>{label}</Text>
      <MaterialIcons name="chevron-right" size={18} color={colors.muted} />
    </Pressable>
  );
}
