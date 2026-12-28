import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Text } from '../../components/Text';

import { Stack, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { createAccount } from '../../lib/auth';
import { colors } from '../../lib/theme';
import { AuthCard, authStyles as s } from '../../components/AuthCard';

/** Stitch create account: Email, then Password. The code step follows. */
export default function CreateAccount() {
  const [step, setStep] = useState<0 | 1>(0);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function next() {
    if (!email.trim()) { setError('Enter your email.'); return; }
    setError('');
    setStep(1);
  }

  async function onCreate() {
    if (password.length < 8) { setError('Use at least 8 characters.'); return; }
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
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <Stack.Screen options={{ title: 'Create account', headerShown: false }} />
      <AuthCard
        steps={['Email', 'Password', 'Code']}
        current={step}
        headline="Create your account"
        body={step === 0 ? "Use the email you'd like to sign up with." : 'Enter a password to continue.'}
        onBack={() => (step === 1 ? setStep(0) : router.back())}
      >
        {step === 0 && (
          <>
            <View style={{ gap: 6 }}>
              <Text style={s.label}>Email</Text>
              <TextInput style={s.input} value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
            </View>
            <Pressable onPress={next} accessibilityRole="button" style={s.primaryWrap}>
              <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.primary}>
                <Text style={s.primaryText}>Continue</Text>
              </LinearGradient>
            </Pressable>
            <Pressable onPress={() => router.replace('/me/sign-in')} accessibilityRole="link">
              <Text style={s.link}>Already have an account? Sign in</Text>
            </Pressable>
          </>
        )}
        {step === 1 && (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: 12, borderRadius: 12, backgroundColor: colors.cardLow, borderWidth: 1, borderColor: 'rgba(44,49,58,0.6)' }}>
              <Text style={{ color: colors.text, fontSize: 14, flex: 1 }} numberOfLines={1}>{email}</Text>
              <Pressable onPress={() => setStep(0)} accessibilityRole="button">
                <Text style={{ color: colors.accent, fontSize: 13, textDecorationLine: 'underline' }}>Change</Text>
              </Pressable>
            </View>
            <View style={{ gap: 6 }}>
              <Text style={s.label}>Password</Text>
              <View style={s.passRow}>
                <TextInput style={[s.input, { flex: 1, borderWidth: 0 }]} value={password} onChangeText={setPassword} placeholder="At least 8 characters" placeholderTextColor={colors.muted} secureTextEntry={!show} autoComplete="new-password" />
                <Pressable onPress={() => setShow((v) => !v)} accessibilityRole="button" accessibilityLabel={show ? 'Hide password' : 'Show password'} hitSlop={8}>
                  <MaterialIcons name={show ? 'visibility-off' : 'visibility'} size={18} color={colors.muted} />
                </Pressable>
              </View>
            </View>
            <Pressable onPress={onCreate} disabled={busy} accessibilityRole="button" style={s.primaryWrap}>
              <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.primary}>
                <Text style={s.primaryText}>{busy ? 'Creating…' : 'Create account'}</Text>
              </LinearGradient>
            </Pressable>
          </>
        )}
        {error ? <Text style={s.error}>{error}</Text> : null}
      </AuthCard>
    </SafeAreaView>
  );
}
