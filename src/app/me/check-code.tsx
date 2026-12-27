import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { resendCode, verifyCode } from '../../lib/auth';
import { colors } from '../../lib/theme';

/** Six-digit code from the email. Used for new accounts and for password resets. */
export default function CheckCode() {
  const { email = '', mode = 'signup' } = useLocalSearchParams<{ email: string; mode: 'signup' | 'recovery' }>();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');

  async function onVerify() {
    setBusy(true);
    setError('');
    try {
      await verifyCode(email, code.trim(), mode);
      if (mode === 'recovery') router.replace('/me/new-password');
      else router.replace('/me/verified');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That code did not work.');
    } finally {
      setBusy(false);
    }
  }

  async function onResend() {
    setError('');
    try {
      await resendCode(email, mode);
      setNote('A new code is on its way.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send a new code.');
    }
  }

  return (
    <View style={styles.wrap}>
      <Stack.Screen options={{ title: 'Check your email' }} />
      <Text style={styles.text}>Enter the six-digit code we sent to {email}.</Text>
      <TextInput style={styles.input} value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))} placeholder="123456" placeholderTextColor={colors.muted} keyboardType="number-pad" maxLength={6} />
      <Pressable style={[styles.btn, busy && { opacity: 0.6 }]} onPress={onVerify} disabled={busy || code.length !== 6} accessibilityRole="button">
        <Text style={styles.btnText}>{busy ? 'Checking…' : 'Verify code'}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {note ? <Text style={styles.note}>{note}</Text> : null}
      <Pressable onPress={onResend} accessibilityRole="button"><Text style={styles.link}>Send a new code</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, padding: 24, gap: 14, justifyContent: 'center' },
  text: { color: colors.text, fontSize: 16, textAlign: 'center' },
  input: { backgroundColor: colors.card, color: colors.text, borderRadius: 12, paddingHorizontal: 16, height: 52, fontSize: 22, textAlign: 'center', letterSpacing: 6 },
  btn: { backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#06140e', fontWeight: '700', fontSize: 16 },
  link: { color: colors.accent, textAlign: 'center', fontSize: 15 },
  note: { color: colors.muted, textAlign: 'center' },
  error: { color: colors.danger, textAlign: 'center' },
});
