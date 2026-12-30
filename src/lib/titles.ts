import { supabase } from './supabase';
import type { Provider, Title } from './types';

const FIELDS = 'id,name,kind,poster_url,backdrop_url,synopsis,genre,release_year,release_date,rating,vote_count,seasons,created_at';

/** Titles that are published and not in the trash. Same rules as the website. */
function published() {
  return supabase.from('titles').select(FIELDS).is('deleted_at', null).eq('status', 'published');
}

export async function fetchPopular(limit = 20): Promise<Title[]> {
  const { data, error } = await published().order('vote_count', { ascending: false, nullsFirst: false }).limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as Title[];
}

/** A fresh "For you" pick: draws from the top 60 popular titles so every Refresh shows different ones. */
export async function fetchForYou(count = 12): Promise<Title[]> {
  const pool = await fetchPopular(60);
  return [...pool].sort(() => Math.random() - 0.5).slice(0, count);
}

export async function fetchNewest(limit = 8): Promise<Title[]> {
  const { data, error } = await published().order('created_at', { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as Title[];
}

export async function searchTitles(term: string, limit = 30): Promise<Title[]> {
  // Remove characters that have a meaning in PostgREST filters.
  const safe = term.replace(/[%,()_\\]/g, ' ').trim();
  if (!safe) return [];
  const { data, error } = await published().ilike('name', `%${safe}%`).order('vote_count', { ascending: false, nullsFirst: false }).limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as Title[];
}

export async function fetchTitle(id: string): Promise<Title | null> {
  const { data, error } = await supabase.from('titles').select(`${FIELDS},cast_members,trailer_key`).eq('id', id).is('deleted_at', null).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Title) ?? null;
}

/** Services a title can be watched on. Only ticked services with working links appear, as on the website. */
export async function fetchProviders(titleId: string): Promise<Provider[]> {
  const { data, error } = await supabase
    .from('title_providers')
    .select('provider_id, ticked, link_status, download_url, file_size, resolution, providers(name)')
    .eq('title_id', titleId)
    .eq('ticked', true)
    .eq('link_status', 'ok');
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: any) => ({
    provider_id: r.provider_id,
    name: r.providers?.name ?? 'Service',
    hasDownload: Boolean(r.download_url),
    fileSize: r.file_size ?? null,
    resolution: r.resolution ?? null,
  }));
}

/** Titles whose release date is still ahead, soonest first. Used for the Home "Coming soon" list. */
export async function fetchUpcoming(limit = 5): Promise<Title[]> {
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await published().gte('release_date', today).order('release_date', { ascending: true }).limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as Title[];
}

/** Titles marked "featured" on the website, for the swipeable banner on the home page. */
export async function fetchFeatured(limit = 10): Promise<Title[]> {
  const { data, error } = await published().eq('featured', true).order('created_at', { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as Title[];
}
