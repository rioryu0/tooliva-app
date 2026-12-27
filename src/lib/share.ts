import { Alert, PermissionsAndroid, Platform } from 'react-native';

/** Only video files can be sent or received. Anything else is refused on both phones. */
export const VIDEO_EXTENSIONS = ['mp4', 'm4v', 'mkv', 'mov', 'webm', '3gp', 'avi', 'wmv', 'flv', 'ts'];

export function isVideoName(name: string): boolean {
  const dot = name.lastIndexOf('.');
  if (dot <= 0) return false;
  return VIDEO_EXTENSIONS.includes(name.slice(dot + 1).toLowerCase());
}

export type ShareMeta = { name: string; size: number | null };

export function encodeMeta(meta: ShareMeta): string {
  return JSON.stringify(meta);
}

export function decodeMeta(raw: string): ShareMeta | null {
  try {
    const v = JSON.parse(raw);
    if (typeof v?.name !== 'string') return null;
    return { name: v.name, size: typeof v.size === 'number' ? v.size : null };
  } catch {
    return null;
  }
}

const NEARBY_PERMISSIONS = [
  'android.permission.BLUETOOTH_ADVERTISE',
  'android.permission.BLUETOOTH_CONNECT',
  'android.permission.BLUETOOTH_SCAN',
  'android.permission.NEARBY_WIFI_DEVICES',
  'android.permission.ACCESS_FINE_LOCATION',
] as const;

/**
 * Explains why phone-to-phone sharing needs Bluetooth, nearby devices and location, then asks.
 * Location is needed by Android for nearby connections. It is not used for anything else.
 */
export function askNearbyPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return Promise.resolve(false);
  return new Promise((resolve) => {
    Alert.alert(
      'Find nearby phones',
      'To send or receive a video, Tooliva uses Bluetooth and Wi-Fi to find the phone next to you. Android also asks for location for this, but Tooliva does not track where you are.',
      [
        { text: 'Not now', style: 'cancel', onPress: () => resolve(false) },
        {
          text: 'Continue',
          onPress: async () => {
            const res = await PermissionsAndroid.requestMultiple(NEARBY_PERMISSIONS as never);
            resolve(Object.values(res).every((r) => r === PermissionsAndroid.RESULTS.GRANTED));
          },
        },
      ],
    );
  });
}
