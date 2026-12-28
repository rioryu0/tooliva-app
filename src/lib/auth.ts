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

/** Email and password sign-in. */
export async function signInWithEmail(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(plainSignInError(error.message));
}

/** Turns the server's messages into plain words the user can act on. */
function plainSignInError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login')) return 'The email or password is not right. Check both and try again.';
  if (m.includes('not confirmed')) return 'Your email is not confirmed yet. Create the account again to get a new code, or check your inbox.';
  if (m.includes('rate') || m.includes('too many')) return 'Too many tries. Wait a few minutes and try again.';
  if (m.includes('network') || m.includes('fetch')) return 'No connection. Check your internet and try again.';
  return message;
}

/** New account. Supabase emails a six-digit code, which is checked on the next screen. */
export async function createAccount(email: string, password: string): Promise<void> {
  if (password.length < 8) throw new Error('Use at least 8 characters for the password.');
  const { error } = await supabase.auth.signUp({ email, password });
  if (error) throw new Error(error.message);
}

/** Checks the six-digit code. "signup" confirms a new account; "recovery" lets the user set a new password. */
export async function verifyCode(email: string, token: string, mode: 'signup' | 'recovery'): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({ email, token, type: mode === 'recovery' ? 'recovery' : 'signup' });
  if (error) throw new Error(error.message);
}

/** Sends a new code for the same screen. */
export async function resendCode(email: string, mode: 'signup' | 'recovery'): Promise<void> {
  if (mode === 'recovery') return sendResetCode(email);
  const { error } = await supabase.auth.resend({ type: 'signup', email });
  if (error) throw new Error(error.message);
}

/** Emails a password reset code. */
export async function sendResetCode(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw new Error(error.message);
}

/** Sets the new password after the reset code has been checked. */
export async function setNewPassword(password: string): Promise<void> {
  if (password.length < 8) throw new Error('Use at least 8 characters for the password.');
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(error.message);
}
