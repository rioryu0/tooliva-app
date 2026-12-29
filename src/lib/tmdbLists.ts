import { supabase } from './supabase';
import type { Title } from './types';

/** The daily TMDB lists, in display order. Each row shows only titles we already have. */
const LIST_ORDER = ['trending', 'popular', 'top_rated', 'upcoming', 'now_playing', 'tv_trending', 'tv_popular', 'tv_top_rated', 'tv_airing_today', 'tv_on_the_air'];

type Item = { kind: 'movie' | 'tv'; tmdb_id: number };

export async function fetchTmdbRows(): Promise<{ key: string; label: string; titles: Title[] }[]> {
  const { data: lists, error } = await supabase.from('tmdb_lists').select('key,label,items');
  if (error || !lists) return [];
  const byKey = new Map((lists as { key: string; label: string; items: Item[] }[]).map((l) => [l.key, l]));
  const out: { key: string; label: string; titles: Title[] }[] = [];
  for (const key of LIST_ORDER) {
    const list = byKey.get(key);
    if (!list || !list.items?.length) continue;
    const ids = [...new Set(list.items.map((i) => i.tmdb_id))];
    const { data } = await supabase.from('titles').select('id,name,kind,poster_url,backdrop_url,genre,release_year,release_date,rating,vote_count,created_at,status,tmdb_id').in('tmdb_id', ids).eq('status', 'published').is('deleted_at', null);
    const found = new Map(((data ?? []) as unknown as (Title & { tmdb_id: number })[]).map((t) => [`${t.kind}:${t.tmdb_id}`, t] as [string, Title]));
    const titles = list.items.map((i) => found.get(`${i.kind}:${i.tmdb_id}`)).filter((t): t is Title => t !== undefined).slice(0, 30);
    if (titles.length) out.push({ key: `tmdb-${key}`, label: list.label, titles });
  }
  return out;
}
