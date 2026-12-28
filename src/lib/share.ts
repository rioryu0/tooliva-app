import { Platform } from 'react-native';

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

/**
 * Wi-Fi only sharing (same Wi-Fi or the receiver's hotspot). Android's network discovery needs no
 * runtime permission, so nothing is requested. No Bluetooth and no location.
 */
export function askNearbyPermissions(): Promise<boolean> {
  return Promise.resolve(Platform.OS === 'android');
}
