import { SUPABASE_ANON_KEY, SUPABASE_URL } from './config';
import { supabase } from './supabase';

/** Asks the sign-link function for a link that expires one hour after first use. Same function the website uses. */
export async function getSignedLink(args: { titleId: string; providerId: number; kind: 'watch' | 'download'; episodeId?: string }): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const res = await fetch(`${SUPABASE_URL}/functions/v1/sign-link`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      ...(data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {}),
    },
    body: JSON.stringify(args),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.url) throw new Error(body.error || 'This link is not available.');
  return body.url as string;
}
