import { supabase } from './supabase';
import type { Collection, Title } from './types';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n: number) => String(n).padStart(2, '0');

/** Today's date in the user's own time zone, as YYYY-MM-DD. */
export function localDay(d = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Replaces {year} and {month} in a row label. */
export function resolveLabel(label: string, d = new Date()): string {
  return label.replace('{year}', String(d.getFullYear())).replace('{month}', MONTHS[d.getMonth()]);
}

/** A row shows only when enabled and inside its date window. Same rule as the website. */
export function isActive(c: Collection, day = localDay()): boolean {
  if (!c.enabled) return false;
  if (c.starts_on && day < c.starts_on) return false;
  if (c.ends_on && day > c.ends_on) return false;
  return true;
}

const FIELDS = 'id,name,kind,poster_url,backdrop_url,synopsis,genre,release_year,release_date,rating,vote_count,seasons,created_at';

function publishedTitles() {
  return supabase.from('titles').select(FIELDS).is('deleted_at', null).eq('status', 'published');
}

export async function fetchActiveCollections(): Promise<Collection[]> {
  const { data, error } = await supabase.from('collections').select('*').order('position').order('id');
  if (error) throw new Error(error.message);
  return ((data ?? []) as Collection[]).filter((c) => isActive(c));
}

export async function fetchCollectionTitles(c: Collection, limit = 12): Promise<Title[]> {
  const now = new Date();
  let q = publishedTitles();
  if (c.media !== 'all') q = q.eq('kind', c.media);
  switch (c.kind) {
    case 'popular':
      q = q.order('vote_count', { ascending: false, nullsFirst: false });
      break;
    case 'top_rated':
      q = q.gte('vote_count', 300).order('score', { ascending: false, nullsFirst: false });
      break;
    case 'new_year':
      q = q.eq('release_year', now.getFullYear()).order('release_date', { ascending: false, nullsFirst: false });
      break;
    case 'new_month': {
      const start = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
      q = q.gte('release_date', start).order('release_date', { ascending: false, nullsFirst: false });
      break;
    }
    case 'keyword': {
      const safe = (c.keyword ?? '').replace(/[%,()_\\]/g, ' ').trim();
      if (!safe) return [];
      q = q.ilike('name', `%${safe}%`).order('vote_count', { ascending: false, nullsFirst: false });
      break;
    }
  }
  const { data, error } = await q.limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as Title[];
}
