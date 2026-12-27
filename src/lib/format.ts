export type SortKey = 'name_asc' | 'name_desc' | 'newest' | 'oldest' | 'size_desc' | 'size_asc';
export const SORTS: { key: SortKey; label: string }[] = [
  { key: 'name_asc', label: 'Name A to Z' },
  { key: 'name_desc', label: 'Name Z to A' },
  { key: 'newest', label: 'Newest first' },
  { key: 'oldest', label: 'Oldest first' },
  { key: 'size_desc', label: 'Largest first' },
  { key: 'size_asc', label: 'Smallest first' },
];

export type LocalVideo = { id: string; filename: string; uri: string; creationTime: number; size: number | null; duration: number };

/** Sorts local videos. Size sorts only once sizes are known; unknown sizes sit last. */
export function sortVideos(items: LocalVideo[], key: SortKey): LocalVideo[] {
  const copy = [...items];
  const byName = (a: LocalVideo, b: LocalVideo) => a.filename.localeCompare(b.filename, undefined, { numeric: true, sensitivity: 'base' });
  switch (key) {
    case 'name_asc': return copy.sort(byName);
    case 'name_desc': return copy.sort((a, b) => byName(b, a));
    case 'newest': return copy.sort((a, b) => b.creationTime - a.creationTime);
    case 'oldest': return copy.sort((a, b) => a.creationTime - b.creationTime);
    case 'size_desc': return copy.sort((a, b) => (b.size ?? -1) - (a.size ?? -1));
    case 'size_asc': return copy.sort((a, b) => (a.size ?? Infinity) - (b.size ?? Infinity));
  }
}

export function formatSize(bytes: number | null): string {
  if (bytes === null) return '';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}
