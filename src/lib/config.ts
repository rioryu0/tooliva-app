export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
// Public Google web client ID (not a secret). Used for Google sign-in.
export const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '298132935003-o3to9egf6ms4k6nhueainskdoj6rvarr.apps.googleusercontent.com';
export const SITE_URL = process.env.EXPO_PUBLIC_SITE_URL || 'https://d14f3p1q8tsski.cloudfront.net';
export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
