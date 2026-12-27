export type Title = {
  id: string;
  name: string;
  kind: 'movie' | 'tv';
  poster_url: string | null;
  backdrop_url: string | null;
  synopsis: string | null;
  genre: string | null;
  release_year: number | null;
  release_date: string | null;
  rating: string | null;
  score: number | null;
  vote_count: number | null;
  seasons: number | null;
  created_at: string;
};
export type Provider = { provider_id: number; name: string; hasDownload: boolean; fileSize: string | null; resolution: string | null };
export type Collection = {
  id: number;
  kind: 'popular' | 'top_rated' | 'new_year' | 'new_month' | 'keyword';
  label: string;
  media: 'all' | 'movie' | 'tv';
  keyword: string | null;
  theme: string;
  starts_on: string | null;
  ends_on: string | null;
  enabled: boolean;
  position: number;
};
