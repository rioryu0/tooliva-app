import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const ASKED_KEY = 'tooliva.notifyAsked';

export async function setupNotificationChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('updates', {
    name: 'New titles and updates',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

/** True when the first-launch prompt has already been shown. */
export async function alreadyAsked(): Promise<boolean> {
  return (await AsyncStorage.getItem(ASKED_KEY)) === 'yes';
}

/** Called after the user answers the reason screen, so the system prompt only appears once. */
export async function markAsked() {
  await AsyncStorage.setItem(ASKED_KEY, 'yes');
}

export async function requestNotifications(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const res = await Notifications.requestPermissionsAsync();
  return res.granted;
}
