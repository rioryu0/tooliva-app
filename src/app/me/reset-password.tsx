import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Text } from '../../components/Text';

import { Stack, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { sendResetCode } from '../../lib/auth';
import { colors } from '../../lib/theme';
import { AuthCard, authStyles as s } from '../../components/AuthCard';

/** Stitch reset password: Email, Code, Password. This step sends the code. */
export default function ResetPassword() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onSend() {
    if (!email.trim()) { setError('Enter your email.'); return; }
    setBusy(true);
    setError('');
    try {
      await sendResetCode(email.trim());
      router.replace({ pathname: '/me/check-code', params: { email: email.trim(), mode: 'recovery' } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send the code.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <Stack.Screen options={{ title: 'Reset password', headerShown: false }} />
      <AuthCard
        steps={['Email', 'Code', 'Password']}
        current={0}
        headline="Reset your password"
        body="We'll send a six-digit code to your email."
        onBack={() => router.back()}
      >
        <View style={{ gap: 6 }}>
          <Text style={s.label}>Email</Text>
          <TextInput style={s.input} value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        </View>
        <Pressable onPress={onSend} disabled={busy} accessibilityRole="button" style={s.primaryWrap}>
          <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.primary}>
            <Text style={s.primaryText}>{busy ? 'Sending…' : 'Send code'}</Text>
          </LinearGradient>
        </Pressable>
        {error ? <Text style={s.error}>{error}</Text> : null}
      </AuthCard>
    </SafeAreaView>
  );
}
