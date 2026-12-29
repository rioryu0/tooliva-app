import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../../components/Text';

import { Stack, router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { signInWithGoogle, signInWithEmail } from '../../lib/auth';
import { colors } from '../../lib/theme';

/** Stitch sign in: step 1 email, step 2 password. Google sign-in sits above the email field. */
export default function SignIn() {
  const [step, setStep] = useState<'email' | 'password'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in did not work. Try again.');
    } finally {
      setBusy(false);
    }
  }

  function next() {
    if (!email.trim()) { setError('Enter your email.'); return; }
    setError('');
    setStep('password');
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
    <ScrollView style={styles.wrap} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Sign in', headerShown: false }} />
      <View style={[styles.topBar, { position: 'absolute', top: 8, left: 16, zIndex: 1 }]}>
        <Pressable style={styles.back} onPress={() => (step === 'password' ? setStep('email') : router.back())} accessibilityRole="button" accessibilityLabel="Back">
          <MaterialIcons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.card}>
        {/* Step indicator. */}
        <View style={styles.steps}>
          <View style={styles.stepRow}>
            <View style={[styles.dot, step === 'email' ? styles.dotOn : styles.dotOff]} />
            <Text style={[styles.stepText, step === 'email' && styles.stepTextOn]}>Email</Text>
          </View>
          <View style={styles.stepRow}>
            <View style={[styles.dot, step === 'password' ? styles.dotOn : styles.dotOff]} />
            <Text style={[styles.stepText, step === 'password' && styles.stepTextOn]}>Password</Text>
          </View>
        </View>

        <View style={{ gap: 4 }}>
          <Text style={styles.headline}>Sign in</Text>
          <Text style={styles.body}>{step === 'email' ? 'Use the email you signed up with.' : 'Enter your password to continue.'}</Text>
        </View>

        {step === 'email' && (
          <>
            <Pressable style={[styles.google, busy && { opacity: 0.6 }]} onPress={() => run(signInWithGoogle)} disabled={busy} accessibilityRole="button">
              <Svg width={16} height={16} viewBox="0 0 24 24">
                <Path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                <Path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                <Path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                <Path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
              </Svg>
              <Text style={styles.googleText}>Continue with Google</Text>
            </Pressable>
            <View style={styles.divider}>
              <View style={styles.line} />
              <Text style={styles.or}>OR</Text>
              <View style={styles.line} />
            </View>
            <View style={{ gap: 6 }}>
              <Text style={styles.label}>Email</Text>
              <TextInput style={styles.input} value={email} onChangeText={setEmail} onSubmitEditing={next} returnKeyType="next" placeholder="you@example.com" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
            </View>
            <Pressable onPress={next} accessibilityRole="button" style={styles.primaryWrap}>
              <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primary}>
                <Text style={styles.primaryText}>Continue</Text>
              </LinearGradient>
            </Pressable>
            <Pressable onPress={() => router.push('/me/create-account')} accessibilityRole="link">
              <Text style={styles.link}>New here? Create an account</Text>
            </Pressable>
          </>
        )}

        {step === 'password' && (
          <>
            <View style={styles.selected}>
              <Text style={styles.selectedText} numberOfLines={1}>{email}</Text>
              <Pressable onPress={() => setStep('email')} accessibilityRole="button">
                <Text style={styles.change}>Change</Text>
              </Pressable>
            </View>
            <View style={{ gap: 6 }}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.passRow}>
                <TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]} value={password} onChangeText={setPassword} onSubmitEditing={() => run(() => signInWithEmail(email.trim(), password))} returnKeyType="go" placeholder="Password" placeholderTextColor={colors.muted} secureTextEntry={!show} autoComplete="password" autoCapitalize="none" />
                <Pressable onPress={() => setShow((v) => !v)} accessibilityRole="button" accessibilityLabel={show ? 'Hide password' : 'Show password'} hitSlop={8}>
                  <MaterialIcons name={show ? 'visibility-off' : 'visibility'} size={18} color={colors.muted} />
                </Pressable>
              </View>
            </View>
            <Pressable onPress={() => router.push('/me/reset-password')} accessibilityRole="link">
              <Text style={styles.link}>Forgot your password?</Text>
            </Pressable>
            <Pressable onPress={() => run(() => signInWithEmail(email.trim(), password))} disabled={busy} accessibilityRole="button" style={styles.primaryWrap}>
              <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primary}>
                <Text style={styles.primaryText}>{busy ? 'Signing in…' : 'Sign in'}</Text>
              </LinearGradient>
            </Pressable>
          </>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 48 },
  topBar: { paddingBottom: 16 },
  back: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: colors.line },
  card: {
    gap: 18, padding: 22, borderRadius: 24, marginBottom: 40,
    backgroundColor: 'rgba(27,30,35,0.9)', borderWidth: 1, borderColor: 'rgba(44,49,58,0.8)',
  },
  steps: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotOn: { backgroundColor: colors.accent },
  dotOff: { backgroundColor: colors.line },
  stepText: { color: colors.muted, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase' },
  stepTextOn: { color: colors.text },
  headline: { color: colors.text, fontSize: 22, fontWeight: '600' },
  body: { color: colors.muted, fontSize: 14 },
  google: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: colors.text, borderRadius: 999, paddingVertical: 14 },
  googleText: { color: '#101215', fontWeight: '600', fontSize: 15 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  or: { color: colors.muted, fontSize: 11, letterSpacing: 1 },
  label: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  input: { backgroundColor: colors.cardLow, color: colors.text, borderRadius: 12, paddingHorizontal: 14, height: 48, fontSize: 15, borderWidth: 1, borderColor: 'rgba(46,229,157,0.6)' },
  passRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardLow, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(46,229,157,0.6)', paddingRight: 14 },
  selected: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: 12, borderRadius: 12, backgroundColor: colors.cardLow, borderWidth: 1, borderColor: 'rgba(44,49,58,0.6)' },
  selectedText: { color: colors.text, fontSize: 14, flex: 1 },
  change: { color: colors.accent, fontSize: 13, textDecorationLine: 'underline' },
  primaryWrap: { borderRadius: 999, overflow: 'hidden' },
  primary: { alignItems: 'center', justifyContent: 'center', paddingVertical: 14 },
  primaryText: { color: colors.onAccent, fontWeight: '700', fontSize: 15 },
  link: { color: colors.accent, fontSize: 13, textDecorationLine: 'underline', textAlign: 'center' },
  error: { color: colors.danger, textAlign: 'center' },
});
