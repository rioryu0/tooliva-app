import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { LegalLines } from '../../components/LegalLines';
import { SITE_URL } from '../../lib/config';
import { colors } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import { signOut } from '../../lib/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getReceiveDir, pickReceiveDir, folderName } from '../../lib/received';
import { requestNotifications } from '../../lib/notify';
import { HAPTICS_KEY } from '../../lib/haptics';
import { writeList } from '../../lib/store';

const NOTIFY_KEY = 'tooliva.notifications';

export default function Settings() {
  const [notify, setNotify] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [receiveDir, setReceiveDirState] = useState<string | null>(null);
  const [haptics, setHaptics] = useState(true);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    getReceiveDir().then(setReceiveDirState);
    AsyncStorage.getItem(NOTIFY_KEY).then((v) => v !== null && setNotify(v === 'on'));
    AsyncStorage.getItem(HAPTICS_KEY).then((v) => setHaptics(v !== 'off'));
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
  }, []);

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

  async function chooseFolder() {
    const uri = await pickReceiveDir();
    if (uri) setReceiveDirState(uri);
  }

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={{ paddingBottom: 40 }}>
      <Stack.Screen options={{ title: 'Settings' }} />

      <Text style={styles.section}>Your app</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.rowText}>Notifications</Text>
          <Switch value={notify} onValueChange={toggleNotify} />
        </View>
        <View style={styles.row}>
          <Text style={styles.rowText}>Vibrate on taps</Text>
          <Switch value={haptics} onValueChange={toggleHaptics} />
        </View>
      </View>

      <Text style={styles.section}>History</Text>
      <View style={styles.card}>
        <Pressable style={styles.row} onPress={clearHistory} accessibilityRole="button">
          <Text style={[styles.rowText, { color: colors.danger }]}>{cleared ? 'Watch history cleared' : 'Clear watch history'}</Text>
        </Pressable>
      </View>

      <Text style={styles.section}>Videos you receive</Text>
      <View style={styles.card}>
        <Pressable style={styles.row} onPress={chooseFolder} accessibilityRole="button">
          <Text style={styles.rowText}>Save to</Text>
          <Text style={styles.count}>{receiveDir ? folderName(receiveDir) : 'Choose a folder'} ›</Text>
        </Pressable>
      </View>

      <Text style={styles.section}>About</Text>
      <View style={styles.card}>
        <Link label="Privacy policy" url={`${SITE_URL}/privacy`} />
        <Link label="Terms" url={`${SITE_URL}/terms`} />
        <Link label="Copyright" url={`${SITE_URL}/dmca`} />
        <Link label="Contact" url={`${SITE_URL}/contact`} />
      </View>
      <LegalLines />

      {signedIn && (
        <View style={styles.card}>
          <Pressable style={styles.row} onPress={() => signOut().then(() => setSignedIn(false))} accessibilityRole="button">
            <Text style={[styles.rowText, { color: colors.danger }]}>Log out</Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}

function Link({ label, url }: { label: string; url: string }) {
  return (
    <Pressable style={styles.row} onPress={() => Linking.openURL(url)} accessibilityRole="link">
      <Text style={styles.rowText}>{label}</Text>
      <Text style={styles.count}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  section: { color: colors.muted, marginHorizontal: 16, marginTop: 20, marginBottom: 8, fontSize: 13 },
  card: { backgroundColor: colors.card, borderRadius: 14, marginHorizontal: 16, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  rowText: { color: colors.text, fontSize: 16 },
  count: { color: colors.muted, fontSize: 16 },
});
