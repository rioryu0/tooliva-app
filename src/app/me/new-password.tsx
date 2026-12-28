import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Text } from '../../components/Text';

import { Stack, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { setNewPassword } from '../../lib/auth';
import { colors } from '../../lib/theme';
import { AuthCard, authStyles as s } from '../../components/AuthCard';

/** Stitch set new password: the last step of a reset. */
export default function NewPassword() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onSave() {
    if (password.length < 8) { setError('Use at least 8 characters.'); return; }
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
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <Stack.Screen options={{ title: 'New password', headerShown: false }} />
      <AuthCard
        steps={['Email', 'Code', 'Password']}
        current={2}
        headline="Set new password"
        body="Choose a new password for your account."
        onBack={() => router.back()}
      >
        <View style={{ gap: 6 }}>
          <Text style={s.label}>New password</Text>
          <View style={s.passRow}>
            <TextInput style={[s.input, { flex: 1, borderWidth: 0 }]} value={password} onChangeText={setPassword} placeholder="At least 8 characters" placeholderTextColor={colors.muted} secureTextEntry={!showNew} autoComplete="new-password" />
            <Pressable onPress={() => setShowNew((v) => !v)} accessibilityRole="button" accessibilityLabel={showNew ? 'Hide new password' : 'Show new password'} hitSlop={8}>
              <MaterialIcons name={showNew ? 'visibility-off' : 'visibility'} size={18} color={colors.muted} />
            </Pressable>
          </View>
        </View>
        <View style={{ gap: 6 }}>
          <Text style={s.label}>Confirm password</Text>
          <View style={s.passRow}>
            <TextInput style={[s.input, { flex: 1, borderWidth: 0 }]} value={confirm} onChangeText={setConfirm} placeholder="Re-enter your password" placeholderTextColor={colors.muted} secureTextEntry={!showConfirm} autoComplete="new-password" />
            <Pressable onPress={() => setShowConfirm((v) => !v)} accessibilityRole="button" accessibilityLabel={showConfirm ? 'Hide confirm password' : 'Show confirm password'} hitSlop={8}>
              <MaterialIcons name={showConfirm ? 'visibility-off' : 'visibility'} size={18} color={colors.muted} />
            </Pressable>
          </View>
        </View>
        <Pressable onPress={onSave} disabled={busy} accessibilityRole="button" style={s.primaryWrap}>
          <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.primary}>
            <Text style={s.primaryText}>{busy ? 'Saving…' : 'Set new password'}</Text>
          </LinearGradient>
        </Pressable>
        {error ? <Text style={s.error}>{error}</Text> : null}
      </AuthCard>
    </SafeAreaView>
  );
}
