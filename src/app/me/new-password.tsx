import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { setNewPassword } from '../../lib/auth';
import { colors } from '../../lib/theme';

export default function NewPassword() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onSave() {
    if (password !== confirm) { setError('The two passwords are not the same.'); return; }
    setBusy(true);
    setError('');
    try {
      await setNewPassword(password);
      router.replace('/me/verified');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not set the password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.wrap}>
      <Stack.Screen options={{ title: 'New password' }} />
      <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="New password (at least 8 characters)" placeholderTextColor={colors.muted} secureTextEntry autoComplete="new-password" />
      <TextInput style={styles.input} value={confirm} onChangeText={setConfirm} placeholder="Confirm password" placeholderTextColor={colors.muted} secureTextEntry autoComplete="new-password" />
      <Pressable style={[styles.btn, busy && { opacity: 0.6 }]} onPress={onSave} disabled={busy} accessibilityRole="button">
        <Text style={styles.btnText}>{busy ? 'Saving…' : 'Set new password'}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, padding: 24, gap: 14, justifyContent: 'center' },
  input: { backgroundColor: colors.card, color: colors.text, borderRadius: 12, paddingHorizontal: 16, height: 48, fontSize: 16 },
  btn: { backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#06140e', fontWeight: '700', fontSize: 16 },
  error: { color: colors.danger, textAlign: 'center' },
});
