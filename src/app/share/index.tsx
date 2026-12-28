import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '../../components/Text';

import { Stack, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import { SITE_URL } from '../../lib/config';
import { colors } from '../../lib/theme';
import { ScreenHeader, ui } from '../../components/ScreenHeader';
import { askVideoPermission, checkVideoPermission, listFolderVideos, listLocalVideos } from '../../lib/local';
import { formatSize, type LocalVideo } from '../../lib/format';
import { openExternal } from '../../lib/open';

type Tab = 'Tooliva' | 'Local files' | 'Received';
const TABS: Tab[] = ['Tooliva', 'Local files', 'Received'];

/** Stitch Transfer: three tabs of videos to send, then receive, scan and share the app. Works without internet. */
export default function Transfer() {
  const [tab, setTab] = useState<Tab>('Tooliva');
  const [items, setItems] = useState<LocalVideo[] | null>(null);
  const [needsPermission, setNeedsPermission] = useState(false);

  useEffect(() => {
    let live = true;
    setItems(null);
    setNeedsPermission(false);
    (async () => {
      if (tab === 'Local files') {
        if ((await checkVideoPermission()) !== 'granted') {
          if (live) { setNeedsPermission(true); setItems([]); }
          return;
        }
        const all = await listLocalVideos();
        if (live) setItems(all);
        return;
      }
      const folder = await listFolderVideos();
      // Received files land in the folder the user picked, so the newest ones come first.
      const sorted = tab === 'Received' ? [...folder].sort((a, b) => b.creationTime - a.creationTime) : folder;
      if (live) setItems(sorted);
    })();
    return () => { live = false; };
  }, [tab]);

  async function allowVideos() {
    if ((await askVideoPermission()) === 'granted') {
      setNeedsPermission(false);
      setItems(await listLocalVideos());
    }
  }

  return (
    <View style={ui.page}>
      <Stack.Screen options={{ title: 'Transfer', headerShown: false }} />
      <ScreenHeader title="Transfer" />
      <ScrollView contentContainerStyle={ui.content}>
        <View style={{ flexDirection: 'row', gap: 18, borderBottomWidth: 1, borderBottomColor: colors.line }}>
          {TABS.map((t) => {
            const on = tab === t;
            return (
              <Pressable key={t} onPress={() => setTab(t)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={{ paddingBottom: 10, borderBottomWidth: 2, borderBottomColor: on ? colors.accent : 'transparent' }}>
                <Text style={{ color: on ? colors.accent : colors.muted, fontWeight: '600', fontSize: 14 }}>{t}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={{ gap: 10 }}>
          {items === null && <Text style={ui.muted}>Loading…</Text>}
          {needsPermission && (
            <Pressable onPress={allowVideos} accessibilityRole="button" style={[ui.card, { padding: 16, gap: 6 }]}>
              <Text style={{ color: colors.text, fontWeight: '600' }}>Allow access to your videos</Text>
              <Text style={ui.muted}>Tooliva needs this to list the videos on your phone. Tap to allow.</Text>
            </Pressable>
          )}
          {items !== null && items.length === 0 && !needsPermission && (
            <Text style={ui.muted}>{tab === 'Received' ? 'Videos you receive appear here.' : 'No videos yet.'}</Text>
          )}
          {(items ?? []).slice(0, 50).map((v) => (
            <Pressable
              key={v.id}
              onPress={() => router.push({ pathname: '/share/send', params: { path: v.uri, name: v.filename, size: v.size != null ? String(v.size) : '' } })}
              accessibilityRole="button"
              accessibilityLabel={`Send ${v.filename}`}
              style={({ pressed }) => [ui.card, { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 }, pressed && { opacity: 0.8 }]}
            >
              <View style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardHighest }}>
                <MaterialIcons name="movie" size={22} color={colors.accent} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: colors.text, fontWeight: '600', fontSize: 15 }} numberOfLines={1}>{v.filename}</Text>
                <Text style={ui.rowMuted}>{formatSize(v.size)}</Text>
              </View>
              <MaterialIcons name="send" size={20} color={colors.accent} />
            </Pressable>
          ))}
        </View>

        <Pressable onPress={() => router.push('/share/receive')} accessibilityRole="button" style={ui.primaryWrap}>
          <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[ui.primary, { alignItems: 'flex-start', paddingHorizontal: 18, paddingVertical: 16, gap: 4 }]}>
            <Text style={{ color: colors.onAccent, fontWeight: '700', fontSize: 16 }}>Receive a video</Text>
            <Text style={{ color: colors.onAccent, opacity: 0.75, fontSize: 13 }}>Keep this screen open on the receiving phone</Text>
          </LinearGradient>
        </Pressable>

        <ActionCard icon="qr-code-scanner" title="Scan a QR code" text="Open a Tooliva title from a code on another screen" onPress={() => router.push('/share/scan')} />
        <ActionCard icon="open-in-new" title="Get the app from the website" text="Opens the Tooliva download page" onPress={() => openExternal(`${SITE_URL}/downloads`)} />

        <View style={[ui.card, { padding: 20, gap: 14, alignItems: 'center' }]}>
          <Text style={{ color: colors.text, fontWeight: '600', fontSize: 16, alignSelf: 'flex-start' }}>Scan to get Tooliva</Text>
          <View style={{ backgroundColor: '#ffffff', padding: 12, borderRadius: 14 }}>
            <QRCode value={`${SITE_URL}/downloads`} size={180} color="#101215" backgroundColor="#ffffff" />
          </View>
          <Text style={[ui.muted, { textAlign: 'center' }]}>Point another phone's camera at this code. It opens the download page, so no file is sent over.</Text>
        </View>

        <View style={[ui.card, { padding: 14 }]}>
          <Text style={ui.muted}>Only video files can be sent. Nearby sharing needs Bluetooth and location turned on.</Text>
        </View>
      </ScrollView>
    </View>
  );
}

function ActionCard({ icon, title, text, onPress }: { icon: keyof typeof MaterialIcons.glyphMap; title: string; text: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [ui.card, { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 }, pressed && { opacity: 0.8 }]}>
      <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardHighest }}>
        <MaterialIcons name={icon} size={22} color={colors.accent} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: colors.text, fontWeight: '600', fontSize: 16 }}>{title}</Text>
        <Text style={ui.muted}>{text}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={20} color={colors.muted} />
    </Pressable>
  );
}
