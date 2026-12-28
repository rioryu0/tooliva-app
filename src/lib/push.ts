import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './config';
import { alreadyAsked, requestNotifications, setupNotificationChannel } from './notify';

// Show pushes as banners even while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/**
 * Registers this phone for push notifications. Runs only after the first-launch reason screen,
 * so the system prompt never appears out of nowhere. Saves the device token in push_tokens.
 */
export async function registerForPush(): Promise<void> {
  if (Platform.OS !== 'android') return;
  if (!(await alreadyAsked())) return;
  await setupNotificationChannel();
  if (!(await requestNotifications())) return;
  const device = await Notifications.getDevicePushTokenAsync();
  const token = String(device.data);
  // Saves or refreshes this phone's token. Tokens are private: the app can't read them back.
  await fetch(`${SUPABASE_URL}/rest/v1/push_tokens?on_conflict=token`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({ token, platform: 'android', last_seen: new Date().toISOString() }),
  });
}
