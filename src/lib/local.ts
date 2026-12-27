import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import type { LocalVideo } from './format';

export type Permission = 'granted' | 'denied';

/** Checks, without asking, whether video access is already on. */
export async function checkVideoPermission(): Promise<Permission> {
  const res = await MediaLibrary.getPermissionsAsync(false, ['video']);
  return res.granted ? 'granted' : 'denied';
}

/** Asks for video access. Call this only after the user taps the button that explains why. */
export async function askVideoPermission(): Promise<Permission> {
  const res = await MediaLibrary.requestPermissionsAsync(false, ['video']);
  return res.granted ? 'granted' : 'denied';
}

/** Lists every video file on the phone, with its name and format, such as clip.mp4. */
export async function listLocalVideos(): Promise<LocalVideo[]> {
  const found: LocalVideo[] = [];
  let after: string | undefined;
  for (;;) {
    const page = await MediaLibrary.getAssetsAsync({ mediaType: MediaLibrary.MediaType.VIDEO, first: 500, after, sortBy: ['creationTime'] });
    for (const a of page.assets) {
      found.push({ id: a.id, filename: a.filename, uri: a.uri, creationTime: a.creationTime, size: null, duration: a.duration });
    }
    if (!page.hasNextPage) break;
    after = page.endCursor;
  }
  return found;
}

/** Fills in file sizes. Done in the background, because each size needs a lookup. */
export async function withSize(item: LocalVideo): Promise<LocalVideo> {
  if (item.size !== null) return item;
  try {
    const info = await MediaLibrary.getAssetInfoAsync(item.id);
    const local = info.localUri ?? item.uri;
    const file = await FileSystem.getInfoAsync(local);
    return { ...item, size: file.exists && 'size' in file ? file.size : null };
  } catch {
    return item;
  }
}
