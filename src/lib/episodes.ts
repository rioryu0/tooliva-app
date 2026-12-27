import { supabase } from './supabase';

export type EpisodeLink = { providerId: number; name: string; hasDownload: boolean };
export type Episode = { id: string; season: number; episode: number; name: string | null; links: EpisodeLink[] };

/** Episodes of a series, with the services that have a working link for each one. */
export async function fetchEpisodes(titleId: string): Promise<Episode[]> {
  const { data: eps, error } = await supabase
    .from('episodes')
    .select('id, season, episode, name')
    .eq('title_id', titleId)
    .order('season')
    .order('episode')
    .limit(5000);
  if (error) throw new Error(error.message);

  const { data: links, error: linkErr } = await supabase
    .from('episode_links')
    .select('episode_id, provider_id, download_url, providers(name), episodes!inner(title_id)')
    .eq('episodes.title_id', titleId)
    .limit(20000);
  if (linkErr) throw new Error(linkErr.message);

  const byEpisode = new Map<string, EpisodeLink[]>();
  for (const r of (links ?? []) as any[]) {
    const list = byEpisode.get(r.episode_id) ?? [];
    list.push({ providerId: r.provider_id, name: r.providers?.name ?? 'Service', hasDownload: Boolean(r.download_url) });
    byEpisode.set(r.episode_id, list);
  }
  return ((eps ?? []) as any[]).map((e) => ({
    id: e.id,
    season: e.season,
    episode: e.episode,
    name: e.name ?? null,
    links: byEpisode.get(e.id) ?? [],
  }));
}
