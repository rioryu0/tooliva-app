import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory } from 'expo-file-system';

const KEY = 'tooliva.receiveDir';

/** The folder the user picked for received videos. Android lets the user choose any folder that is not a protected system folder. */
export async function getReceiveDir(): Promise<string | null> {
  return AsyncStorage.getItem(KEY);
}

/** Opens Android's folder picker. Returns null if the user cancels. */
export async function pickReceiveDir(): Promise<string | null> {
  try {
    const dir = await Directory.pickDirectoryAsync();
    await AsyncStorage.setItem(KEY, dir.uri);
    return dir.uri;
  } catch {
    return null;
  }
}

/** A readable name for a folder URI, such as "Movies". */
export function folderName(uri: string): string {
  const part = decodeURIComponent(uri).split(/[/:]/).filter(Boolean).pop() ?? 'Folder';
  return part;
}
