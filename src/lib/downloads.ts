import * as LegacyFS from 'expo-file-system/legacy';
import { Directory, File, Paths } from 'expo-file-system';

/**
 * The app's own folder on Android. Android lets an app write here without any permission,
 * and it is not shown in the phone's media or gallery apps. Uninstalling the app removes it.
 */
const APP_FILES = 'file:///storage/emulated/0/Android/data/one.museplay.app/files';

/** Makes a name safe for a folder or file on Android. */
export function safeName(name: string): string {
  return name.replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, ' ').trim().slice(0, 120) || 'Untitled';
}

/** Creates a folder and any missing parents. */
function ensureDir(dir: Directory) {
  if (dir.exists) return;
  ensureDir(dir.parentDirectory);
  dir.create();
}

/** The MusePlay root folder. Created on first use. Its subfolders are app, d and received. */
export function musePlayRoot(): Directory {
  const root = new Directory(APP_FILES, 'MusePlay');
  ensureDir(root);
  ensureDir(new Directory(root, 'app'));
  ensureDir(new Directory(root, 'd'));
  ensureDir(new Directory(root, 'received'));
  return root;
}

/** The MusePlay folder URI. Always available now; no folder needs choosing. */
export async function getMusePlayDir(): Promise<string | null> {
  try {
    return musePlayRoot().uri;
  } catch {
    return null;
  }
}

/**
 * Saves one licensed file into MusePlay/d.
 * Movies go in d/<Title>/. Series go in d/<Title>/s<season>/.
 * The file is first downloaded to the app's cache (so progress can be shown), then copied into the folder.
 */
export async function downloadToFolder(args: {
  url: string;
  title: string;
  season?: number;
  fileName: string;
  onProgress: (fraction: number) => void;
}): Promise<string> {
  const root = musePlayRoot();
  const parts = [root, 'd', safeName(args.title)];
  if (args.season) parts.push(`s${args.season}`);
  const target = new Directory(...(parts as [Directory, ...string[]]));
  ensureDir(target);

  const fileName = safeName(args.fileName);
  const tempDir = new Directory(Paths.cache, `dl-${Date.now()}`);
  tempDir.create();
  const tempFile = new File(tempDir, fileName);

  try {
    const task = LegacyFS.createDownloadResumable(args.url, tempFile.uri, {}, (p) => {
      if (p.totalBytesExpectedToWrite > 0) {
        args.onProgress(p.totalBytesWritten / p.totalBytesExpectedToWrite);
      }
    });
    const result = await task.downloadAsync();
    if (!result) throw new Error('Download was cancelled.');

    tempFile.copy(target);
    return new File(target, fileName).uri;
  } finally {
    tempDir.delete();
  }
}
