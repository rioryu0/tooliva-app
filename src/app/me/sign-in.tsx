import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { signInWithGoogle } from '../../lib/auth';
import { colors } from '../../lib/theme';

export default function SignIn() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onGoogle() {
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle();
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
      <Text style={styles.text}>Sign in to keep your lists and get your user ID.</Text>
      <Pressable style={[styles.btn, busy && { opacity: 0.6 }]} onPress={onGoogle} disabled={busy} accessibilityRole="button">
        <Text style={styles.btnText}>{busy ? 'Signing in…' : 'Continue with Google'}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, padding: 24, gap: 16, justifyContent: 'center' },
  text: { color: colors.text, fontSize: 16, textAlign: 'center' },
  btn: { backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#06140e', fontWeight: '700', fontSize: 16 },
  error: { color: colors.danger, textAlign: 'center' },
});
