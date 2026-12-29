import { supabase } from './supabase';
import type { Title } from './types';

/** Same rules as the website: a title matches when its country, language and genres fit. */
export type Category = { label: string; countries?: string[]; language?: string[]; genre?: string };

export const CATEGORIES: Category[] = [
  { label: 'Hollywood', countries: ['US'], language: ['en'] },
  { label: 'Bollywood', language: ['hi'] },
  { label: 'Nollywood', countries: ['NG'] },
  { label: 'Anime', language: ['ja'], genre: 'Animation' },
  { label: 'Korean', language: ['ko'] },
  { label: 'Turkish', language: ['tr'] },
  { label: 'Spanish', language: ['es'] },
  { label: 'French', language: ['fr'] },
  { label: 'Chinese', language: ['zh', 'cn'] },
];

export async function fetchCategory(cat: Category, limit = 30): Promise<Title[]> {
  let q = supabase.from('titles').select('id,name,kind,poster_url,backdrop_url,genre,release_year,release_date,rating,vote_count,created_at,status').is('deleted_at', null).eq('status', 'published');
  if (cat.language) q = q.in('original_language', cat.language);
  if (cat.countries) q = q.overlaps('countries', cat.countries);
  if (cat.genre) q = q.contains('genres', [cat.genre]);
  const { data, error } = await q.order('created_at', { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as Title[];
}
