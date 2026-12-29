import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

/** My List, My Likes and Watch History are kept on the phone. Titles are saved as small records so the lists work offline. */
export type Saved = { id: string; name: string; poster_url: string | null; kind: 'movie' | 'tv'; at: number };
export type ListKey = 'myList' | 'myLikes' | 'history';

export async function readList(key: ListKey): Promise<Saved[]> {
  const raw = await AsyncStorage.getItem(`tooliva.${key}`);
  return raw ? (JSON.parse(raw) as Saved[]) : [];
}

export async function writeList(key: ListKey, items: Saved[]) {
  await AsyncStorage.setItem(`tooliva.${key}`, JSON.stringify(items));
}

export async function toggleInList(key: ListKey, item: Omit<Saved, 'at'>): Promise<boolean> {
  const items = await readList(key);
  const has = items.some((i) => i.id === item.id);
  const next = has ? items.filter((i) => i.id !== item.id) : [{ ...item, at: Date.now() }, ...items];
  await writeList(key, next);
  return !has;
}

export async function addToHistory(item: Omit<Saved, 'at'>) {
  const items = (await readList('history')).filter((i) => i.id !== item.id);
  await writeList('history', [{ ...item, at: Date.now() }, ...items].slice(0, 200));
}

/** Reads one saved list and keeps it up to date. */
export function useSavedList(key: ListKey) {
  const [items, setItems] = useState<Saved[] | null>(null);
  // Reload every time the screen is shown, so titles watched since the last visit appear.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      readList(key).then((v) => alive && setItems(v));
      return () => { alive = false; };
    }, [key]),
  );
  return items;
}
