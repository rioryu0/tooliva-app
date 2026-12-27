import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { createAccount } from '../../lib/auth';
import { colors } from '../../lib/theme';

export default function CreateAccount() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onCreate() {
    setBusy(true);
    setError('');
    try {
      await createAccount(email.trim(), password);
      router.replace({ pathname: '/me/check-code', params: { email: email.trim(), mode: 'signup' } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the account.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.wrap}>
      <Stack.Screen options={{ title: 'Create account' }} />
      <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="Password (at least 8 characters)" placeholderTextColor={colors.muted} secureTextEntry autoComplete="new-password" />
      <Pressable style={[styles.btn, busy && { opacity: 0.6 }]} onPress={onCreate} disabled={busy} accessibilityRole="button">
        <Text style={styles.btnText}>{busy ? 'Creating…' : 'Create account'}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable onPress={() => router.replace('/me/sign-in')} accessibilityRole="link"><Text style={styles.link}>Already have an account? Sign in</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, padding: 24, gap: 14, justifyContent: 'center' },
  input: { backgroundColor: colors.card, color: colors.text, borderRadius: 12, paddingHorizontal: 16, height: 48, fontSize: 16 },
  btn: { backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#06140e', fontWeight: '700', fontSize: 16 },
  link: { color: colors.accent, textAlign: 'center', fontSize: 15 },
  error: { color: colors.danger, textAlign: 'center' },
});
