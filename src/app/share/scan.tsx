import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';

import { Stack, router } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { MaterialIcons } from '@expo/vector-icons';
import { SITE_URL } from '../../lib/config';
import { colors } from '../../lib/theme';
import { PAIR_PREFIX, setScannedPairCode } from '../../lib/pair';
import { openExternal } from '../../lib/open';

/** Scans a QR code. MusePlay links open in the app; other codes are shown as text. Nothing is sent anywhere. */
export default function Scan() {
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [found, setFound] = useState<string | null>(null);

  function onScanned({ data }: { data: string }) {
    if (found) return;
    if (data.startsWith(PAIR_PREFIX)) {
      setScannedPairCode(data.slice(PAIR_PREFIX.length).trim());
      router.back();
      return;
    }
    setFound(data);
    if (data.startsWith(SITE_URL + '/title/')) {
      const id = data.slice((SITE_URL + '/title/').length).split(/[?#]/)[0];
      router.replace({ pathname: '/title/[id]', params: { id } });
    } else if (/^https?:\/\//i.test(data)) {
      openExternal(data);
    }
  }

  if (!permission) return <View style={styles.wrap} />;

  if (!permission.granted) {
    return (
      <View style={styles.wrap}>
        <Stack.Screen options={{ title: 'Scan a code' }} />
        <Text style={styles.text}>MusePlay needs the camera to scan a code.</Text>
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
      <View style={styles.top}>
        <Pressable style={styles.iconBtn} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close scanner">
          <MaterialIcons name="close" size={22} color="#F5F3EE" />
        </Pressable>
        <Pressable style={[styles.iconBtn, torch && { backgroundColor: colors.accent }]} onPress={() => setTorch((t) => !t)} accessibilityRole="button" accessibilityLabel="Toggle torch" accessibilityState={{ selected: torch }}>
          <MaterialIcons name={torch ? 'flash-on' : 'flash-off'} size={22} color={torch ? colors.onAccent : '#F5F3EE'} />
        </Pressable>
      </View>
      <View style={styles.bottom}>
        <Text style={styles.hint}>Please place QR code into frame</Text>
        <Text style={styles.result}>Align device code to transfer</Text>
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
  top: { position: 'absolute', top: 56, left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between' },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(16,18,21,0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  frame: { position: 'absolute', top: '25%', alignSelf: 'center', width: 240, height: 240, borderWidth: 3, borderColor: colors.accent, borderRadius: 18 },
  bottom: { position: 'absolute', bottom: 40, left: 20, right: 20, alignItems: 'center', gap: 12 },
  hint: { color: '#f2f2f2', fontSize: 15, textAlign: 'center' },
  result: { color: colors.muted, fontSize: 13, textAlign: 'center' },
  btn: { backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 14, paddingHorizontal: 28 },
  btnText: { color: '#06140e', fontWeight: '700', fontSize: 16 },
  btnAlt: { backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 999, paddingVertical: 12, paddingHorizontal: 24 },
  btnTextAlt: { color: '#f2f2f2', fontWeight: '600' },
});
