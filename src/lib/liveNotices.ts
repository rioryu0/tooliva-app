import { Alert } from 'react-native';
import { supabase } from './supabase';
import { openNotificationLink } from './push';

type Notice = { audience: string; kind?: string; message: string; link: string | null };

/**
 * Shows a pop-up the moment a new notice is saved for this phone.
 * The database only sends rows this user is allowed to read, so admin-only notices never arrive.
 * Returns a cleanup function.
 */
export function listenForLiveNotices(): () => void {
  const channel = supabase
    .channel('app-live-notices')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, (payload) => {
      const n = payload.new as Notice;
      // Newsletters already arrive as a phone push, so skip the pop-up to avoid showing them twice.
      if (!n || n.audience === 'admins' || n.kind === 'newsletter' || !n.message) return;
      if (n.link) {
        Alert.alert('MusePlay', n.message, [
          { text: 'Later', style: 'cancel' },
          { text: 'Open', onPress: () => openNotificationLink(n.link) },
        ]);
      } else {
        Alert.alert('MusePlay', n.message);
      }
    })
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
