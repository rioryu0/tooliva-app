import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { GOOGLE_WEB_CLIENT_ID } from './config';
import { supabase } from './supabase';

let configured = false;
function configure() {
  if (configured) return;
  GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });
  configured = true;
}

/** Native Google sign-in. The app gets a Google ID token and Supabase checks it. The user never leaves the app. */
export async function signInWithGoogle(): Promise<void> {
  configure();
  await GoogleSignin.hasPlayServices();
  const result = await GoogleSignin.signIn();
  if (result.type !== 'success' || !result.data.idToken) throw new Error('Sign-in was cancelled.');
  const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: result.data.idToken });
  if (error) throw new Error(error.message);
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}
