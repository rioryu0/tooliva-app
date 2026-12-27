import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { signInWithGoogle, signInWithEmail } from '../../lib/auth';
import { colors } from '../../lib/theme';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in did not work.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.wrap}>
      <Stack.Screen options={{ title: 'Sign in' }} />
      <Pressable style={[styles.btn, busy && { opacity: 0.6 }]} onPress={() => run(signInWithGoogle)} disabled={busy} accessibilityRole="button">
        <Text style={styles.btnText}>Continue with Google</Text>
      </Pressable>
      <Text style={styles.or}>or</Text>
      <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor={colors.muted} secureTextEntry autoComplete="password" />
      <Pressable style={[styles.btnSolid, busy && { opacity: 0.6 }]} onPress={() => run(() => signInWithEmail(email.trim(), password))} disabled={busy} accessibilityRole="button">
        <Text style={styles.btnText}>{busy ? 'Signing in…' : 'Sign in'}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable onPress={() => router.push('/me/reset-password')} accessibilityRole="link"><Text style={styles.link}>Forgot your password?</Text></Pressable>
      <Pressable onPress={() => router.push('/me/create-account')} accessibilityRole="link"><Text style={styles.link}>New here? Create an account</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, padding: 24, gap: 14, justifyContent: 'center' },
  input: { backgroundColor: colors.card, color: colors.text, borderRadius: 12, paddingHorizontal: 16, height: 48, fontSize: 16 },
  or: { color: colors.muted, textAlign: 'center' },
  btn: { backgroundColor: colors.card, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  btnSolid: { backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: colors.text, fontWeight: '700', fontSize: 16 },
  link: { color: colors.accent, textAlign: 'center', fontSize: 15 },
  error: { color: colors.danger, textAlign: 'center' },
});
