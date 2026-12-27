import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { SITE_URL } from '../../lib/config';
import { colors } from '../../lib/theme';

/** Scans a QR code. Tooliva links open in the app; other codes are shown as text. Nothing is sent anywhere. */
export default function Scan() {
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [found, setFound] = useState<string | null>(null);

  function onScanned({ data }: { data: string }) {
    if (found) return;
    setFound(data);
    if (data.startsWith(SITE_URL + '/title/')) {
      const id = data.slice((SITE_URL + '/title/').length).split(/[?#]/)[0];
      router.replace({ pathname: '/title/[id]', params: { id } });
    } else if (/^https?:\/\//i.test(data)) {
      Linking.openURL(data).catch(() => {});
    }
  }

  if (!permission) return <View style={styles.wrap} />;

  if (!permission.granted) {
    return (
      <View style={styles.wrap}>
        <Stack.Screen options={{ title: 'Scan a code' }} />
        <Text style={styles.text}>Tooliva needs the camera to scan a code.</Text>
        <Pressable style={styles.btn} onPress={requestPermission} accessibilityRole="button">
          <Text style={styles.btnText}>Allow camera</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <Stack.Screen options={{ title: 'Scan a code' }} />
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={onScanned}
      />
      <View style={styles.frame} pointerEvents="none" />
      <View style={styles.bottom}>
        <Text style={styles.hint}>Please place the QR code inside the frame</Text>
        {found && !found.startsWith(SITE_URL + '/title/') && !/^https?:\/\//i.test(found) ? (
          <Text style={styles.result}>{found}</Text>
        ) : null}
        <Pressable style={styles.btn} onPress={() => setTorch((t) => !t)} accessibilityRole="button">
          <Text style={styles.btnText}>{torch ? 'Torch off' : 'Torch on'}</Text>
        </Pressable>
        {found ? (
          <Pressable style={styles.btnAlt} onPress={() => setFound(null)} accessibilityRole="button">
            <Text style={styles.btnTextAlt}>Scan again</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center', padding: 24, gap: 14 },
  text: { color: colors.text, fontSize: 16, textAlign: 'center' },
  frame: { position: 'absolute', top: '25%', alignSelf: 'center', width: 240, height: 240, borderWidth: 3, borderColor: colors.accent, borderRadius: 18 },
  bottom: { position: 'absolute', bottom: 40, left: 20, right: 20, alignItems: 'center', gap: 12 },
  hint: { color: '#f2f2f2', fontSize: 15, textAlign: 'center' },
  result: { color: colors.muted, fontSize: 13, textAlign: 'center' },
  btn: { backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 14, paddingHorizontal: 28 },
  btnText: { color: '#06140e', fontWeight: '700', fontSize: 16 },
  btnAlt: { backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 999, paddingVertical: 12, paddingHorizontal: 24 },
  btnTextAlt: { color: '#f2f2f2', fontWeight: '600' },
});
