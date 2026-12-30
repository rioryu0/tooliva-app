import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { useCameraPermissions } from 'expo-camera';
import { alreadyAsked, markAsked, requestNotifications, setupNotificationChannel } from '../lib/notify';
import { askVideoPermission } from '../lib/local';
import { askNearbyPermissions } from '../lib/share';
import { colors } from '../lib/theme';

/** Shows the reason for notifications before the system asks. Only shown once. */
export function FirstLaunch() {
  const [show, setShow] = useState(false);
  const [, requestCamera] = useCameraPermissions();

  useEffect(() => {
    setupNotificationChannel().catch(() => {});
    alreadyAsked().then((done) => setShow(!done));
  }, []);

  // Asks for everything the app uses, whichever button is tapped: notifications, video files, and the camera.
  async function answer(allow: boolean) {
    setShow(false);
    await markAsked();
    await requestNotifications().catch(() => false);
    await askVideoPermission().catch(() => 'denied');
    await requestCamera().catch(() => null);
    await askNearbyPermissions().catch(() => false);
  }

  return (
    <Modal visible={show} transparent animationType="fade" onRequestClose={() => answer(false)}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Allow MusePlay to work fully?</Text>
          <Text style={styles.body}>
            MusePlay asks for: notifications (new titles and collection changes), access to videos on your phone (to play and share them), and the camera (to scan a code when sharing). You can change these any time in your phone's settings.
          </Text>
          <Pressable style={styles.primary} onPress={() => answer(true)} accessibilityRole="button">
            <Text style={styles.primaryText}>Allow notifications</Text>
          </Pressable>
          <Pressable style={styles.secondary} onPress={() => answer(false)} accessibilityRole="button">
            <Text style={styles.secondaryText}>Not now</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 20, gap: 12 },
  title: { color: colors.text, fontSize: 18, fontWeight: '700' },
  body: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  primary: { backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 12, alignItems: 'center', marginTop: 6 },
  primaryText: { color: '#06140e', fontWeight: '700' },
  secondary: { paddingVertical: 10, alignItems: 'center' },
  secondaryText: { color: colors.muted },
});
