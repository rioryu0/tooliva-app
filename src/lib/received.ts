import { Directory } from 'expo-file-system';
import { musePlayRoot } from './downloads';

/** Received videos always go to MusePlay/received. The user cannot pick another folder. */
export async function getReceiveDir(): Promise<string | null> {
  return new Directory(musePlayRoot().uri, 'received').uri;
}

/** Kept so older callers still compile. It no longer opens a picker. */
export async function pickReceiveDir(): Promise<string | null> {
  return getReceiveDir();
}

/** A readable name for a folder URI, such as "received". */
export function folderName(uri: string): string {
  const part = decodeURIComponent(uri).split(/[/:]/).filter(Boolean).pop() ?? 'Folder';
  return part;
}
