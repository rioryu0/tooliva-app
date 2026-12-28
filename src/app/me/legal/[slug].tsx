import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Text } from '../../../components/Text';
import { ScreenHeader } from '../../../components/ScreenHeader';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../../../lib/config';
import { LEGAL } from '../../../lib/legalPages';
import { colors } from '../../../lib/theme';

/** Stitch legal pages: Privacy and cookies, Terms of use, Copyright and takedown, and Contact. */
export default function LegalPage() {
  const { slug = 'privacy' } = useLocalSearchParams<{ slug: string }>();
  if (slug === 'contact') return <ContactPage />;
  const page = LEGAL[slug] ?? LEGAL.privacy;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScreenHeader title={page.title} />
      <ScrollView contentContainerStyle={styles.content}>
        {page.lines.map((line, i) => {
          const isHead = /^\d+\.\s/.test(line) || (i === 0 && line === page.title) ? false : /^\d+\.\s/.test(line);
          return <Text key={i} style={isHead ? styles.head : styles.body}>{line}</Text>;
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function send() {
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/send-contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
        body: JSON.stringify({ name, email, message, website: '' }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Couldn't send your message. Try again.");
      setStatus({ ok: true, text: 'Message sent. We will reply by email shortly.' });
      setName(''); setEmail(''); setMessage('');
    } catch (err) {
      setStatus({ ok: false, text: err instanceof Error ? err.message : 'Something went wrong.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScreenHeader title="Contact" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.body}>Questions, corrections or takedown requests? Send a message and we will reply by email.</Text>
        <Text style={styles.label}>Your name</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} maxLength={120} placeholder="Your name" placeholderTextColor={colors.muted} />
        <Text style={styles.label}>Your email</Text>
        <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@example.com" placeholderTextColor={colors.muted} />
        <Text style={styles.label}>Message</Text>
        <TextInput style={[styles.input, styles.area]} value={message} onChangeText={setMessage} multiline maxLength={4000} placeholder="Write your message" placeholderTextColor={colors.muted} />
        <Pressable onPress={send} disabled={busy || !name || !email || !message} accessibilityRole="button" style={[styles.primary, (busy || !name || !email || !message) && { opacity: 0.5 }]}>
          <Text style={styles.primaryText}>{busy ? 'Sending…' : 'Send message'}</Text>
        </Pressable>
        {status ? <Text style={[styles.body, { color: status.ok ? colors.accent : colors.danger }]}>{status.text}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 40, gap: 12 },
  head: { color: colors.text, fontSize: 17, fontWeight: '600', marginTop: 12 },
  body: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  label: { color: colors.text, fontSize: 14, fontWeight: '600', marginTop: 6 },
  input: { borderRadius: 14, backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: 'rgba(44,49,58,0.9)', color: colors.text, fontSize: 16, paddingHorizontal: 14, paddingVertical: 12 },
  area: { minHeight: 140, textAlignVertical: 'top' },
  primary: { alignItems: 'center', marginTop: 10, borderRadius: 999, paddingVertical: 14, backgroundColor: colors.accent },
  primaryText: { color: colors.onAccent, fontSize: 16, fontWeight: '700' },
});
