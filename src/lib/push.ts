import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './config';
import { router } from 'expo-router';
import { alreadyAsked, requestNotifications, setupNotificationChannel } from './notify';
import { openExternal } from './open';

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

/** Opens the link that came with a notification: app pages stay in the app, web links open in the in-app browser. */
export function openNotificationLink(link: unknown): void {
  if (typeof link !== 'string' || !link.trim()) return;
  const target = link.trim();
  if (/^https?:\/\//i.test(target)) {
    openExternal(target);
    return;
  }
  // Only plain in-app paths like /search. Anything else is ignored.
  if (target.startsWith('/') && !target.startsWith('//')) {
    router.push(target as never);
  }
}

/** Listens for taps on notifications, including taps that opened the app from closed. Returns a cleanup function. */
export function listenForTaps(): () => void {
  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    openNotificationLink(response.notification.request.content.data?.link);
  });
  Notifications.getLastNotificationResponseAsync()
    .then((response) => {
      if (!response) return;
      openNotificationLink(response.notification.request.content.data?.link);
      Notifications.clearLastNotificationResponseAsync().catch(() => {});
    })
    .catch(() => {});
  return () => sub.remove();
}
