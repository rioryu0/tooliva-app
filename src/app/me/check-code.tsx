import { SafeAreaView } from 'react-native-safe-area-context';
import { useRef, useState, type ElementRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Text } from '../../components/Text';

import { Stack, router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { resendCode, verifyCode } from '../../lib/auth';
import { colors } from '../../lib/theme';
import { AuthCard, authStyles as s } from '../../components/AuthCard';

/** Stitch code screen: six digit boxes. Used for new accounts (Email, Password, Code) and password resets (Email, Code, Password). */
export default function CheckCode() {
  const { email = '', mode = 'signup' } = useLocalSearchParams<{ email: string; mode: 'signup' | 'recovery' }>();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const input = useRef<ElementRef<typeof TextInput>>(null);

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

  const digits = Array.from({ length: 6 }, (_, i) => code[i] ?? '');
  const steps = mode === 'recovery' ? ['Email', 'Code', 'Password'] : ['Email', 'Password', 'Code'];
  const current = mode === 'recovery' ? 1 : 2;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <Stack.Screen options={{ title: 'Check your email', headerShown: false }} />
      <AuthCard
        steps={steps}
        current={current}
        headline="Check your email"
        body={`Enter the six-digit code sent to ${email}.`}
        onBack={() => router.back()}
      >
        <Pressable onPress={() => input.current?.focus()} accessibilityRole="button" accessibilityLabel="Enter the six-digit code" style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {digits.map((d, i) => (
            <View
              key={i}
              style={{
                width: 44, height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
                backgroundColor: colors.cardLow, borderWidth: 1,
                borderColor: i === code.length ? colors.accent : 'rgba(44,49,58,0.8)',
              }}
            >
              <Text style={{ color: colors.text, fontSize: 20, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{d}</Text>
            </View>
          ))}
          <TextInput
            ref={input}
            value={code}
            onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad"
            maxLength={6}
            autoFocus
            style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
            accessibilityLabel="Six-digit code"
          />
        </Pressable>

        <Pressable onPress={onVerify} disabled={busy || code.length !== 6} accessibilityRole="button" style={[s.primaryWrap, code.length !== 6 && { opacity: 0.5 }]}>
          <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.primary}>
            <Text style={s.primaryText}>{busy ? 'Checking…' : 'Verify code'}</Text>
          </LinearGradient>
        </Pressable>
        <Pressable onPress={onResend} accessibilityRole="button">
          <Text style={s.link}>Send a new code</Text>
        </Pressable>
        {note ? <Text style={s.note}>{note}</Text> : null}
        {error ? <Text style={s.error}>{error}</Text> : null}
      </AuthCard>
    </SafeAreaView>
  );
}
