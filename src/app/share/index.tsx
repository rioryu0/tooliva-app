import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, router } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { SITE_URL } from '../../lib/config';
import { colors } from '../../lib/theme';

/** Transfer hub: send or receive a video with a phone nearby, or share the app itself. Works without internet or mobile data. */
export default function Transfer() {
  return (
    <ScrollView style={styles.wrap} contentContainerStyle={{ padding: 20, gap: 14 }}>
      <Stack.Screen options={{ title: 'Transfer' }} />
      <Text style={styles.intro}>Send a video to a phone nearby. The file goes straight from one phone to the other. Tooliva doesn't keep a copy.</Text>

      <Pressable style={styles.btn} onPress={() => router.push('/share/receive')} accessibilityRole="button">
        <Text style={styles.btnText}>Receive a video</Text>
        <Text style={styles.btnSub}>Keep this screen open on the receiving phone</Text>
      </Pressable>
      <Pressable style={styles.btnAlt} onPress={() => router.push('/(tabs)/downloads')} accessibilityRole="button">
        <Text style={styles.btnTextAlt}>Send a video</Text>
        <Text style={styles.btnSub}>Pick a video from Downloads, then choose the phone</Text>
      </Pressable>

      <Pressable style={styles.btnAlt} onPress={() => router.push('/share/scan')} accessibilityRole="button">
        <Text style={styles.btnTextAlt}>Scan a QR code</Text>
        <Text style={styles.btnSub}>Open a Tooliva title from a code on another screen</Text>
      </Pressable>

      <Text style={styles.section}>Share the app</Text>
      <Pressable style={styles.btnAlt} onPress={() => Linking.openURL(`${SITE_URL}/downloads`)} accessibilityRole="button">
        <Text style={styles.btnTextAlt}>Get the app from the website</Text>
        <Text style={styles.btnSub}>Opens the Tooliva download page</Text>
      </Pressable>

      <View style={styles.qrCard}>
        <Text style={styles.qrTitle}>Scan to get Tooliva</Text>
        <View style={styles.qrBox}>
          <QRCode value={`${SITE_URL}/downloads`} size={180} color="#101215" backgroundColor="#ffffff" />
        </View>
        <Text style={styles.btnSub}>Point another phone's camera at this code. It opens the download page, so no file is sent over.</Text>
      </View>

      <View style={styles.note}>
        <Text style={styles.noteText}>Only video files can be sent. Nearby sharing needs Bluetooth and location turned on.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  intro: { color: colors.text, fontSize: 15, lineHeight: 22 },
  section: { color: colors.muted, fontSize: 13, marginTop: 8, textTransform: 'uppercase' },
  btn: { backgroundColor: colors.accent, borderRadius: 18, padding: 18, gap: 4 },
  btnAlt: { backgroundColor: colors.card, borderRadius: 18, padding: 18, gap: 4 },
  btnText: { color: '#06140e', fontWeight: '800', fontSize: 17 },
  btnTextAlt: { color: colors.text, fontWeight: '800', fontSize: 17 },
  btnSub: { color: colors.muted, fontSize: 13 },
  note: { backgroundColor: colors.card, borderRadius: 14, padding: 14 },
  qrCard: { backgroundColor: colors.card, borderRadius: 18, padding: 18, gap: 12, alignItems: 'center' },
  qrTitle: { color: colors.text, fontWeight: '800', fontSize: 17, alignSelf: 'flex-start' },
  qrBox: { backgroundColor: '#ffffff', padding: 12, borderRadius: 14 },
  noteText: { color: colors.muted, fontSize: 13, lineHeight: 19 },
});
