import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { alreadyAsked, markAsked, requestNotifications, setupNotificationChannel } from '../lib/notify';
import { colors } from '../lib/theme';

/** Shows the reason for notifications before the system asks. Only shown once. */
export function FirstLaunch() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    setupNotificationChannel().catch(() => {});
    alreadyAsked().then((done) => setShow(!done));
  }, []);

  async function answer(allow: boolean) {
    setShow(false);
    await markAsked();
    if (allow) await requestNotifications().catch(() => false);
  }

  return (
    <Modal visible={show} transparent animationType="fade" onRequestClose={() => answer(false)}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Get told about new titles?</Text>
          <Text style={styles.body}>
            MusePlay can send you a message when titles you follow come out or when a collection changes. You can turn this off any time in Settings.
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
