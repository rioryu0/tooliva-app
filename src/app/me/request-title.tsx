import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack } from 'expo-router';
import { sendRequest } from '../../lib/requests';
import { colors } from '../../lib/theme';

export default function RequestTitle() {
  const [name, setName] = useState('');
  const [year, setYear] = useState('');
  const [kind, setKind] = useState<'movie' | 'tv'>('movie');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function onSend() {
    if (!name.trim()) { setError('Please type the title name.'); return; }
    setBusy(true);
    setError('');
    try {
      await sendRequest({ name, year, kind, email, notes });
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send.');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <View style={styles.wrap}>
        <Stack.Screen options={{ title: 'Request a title' }} />
        <Text style={styles.thanks}>Thanks! We will look for it and add it if we can.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={{ padding: 20, gap: 12 }}>
      <Stack.Screen options={{ title: 'Request a title' }} />
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Title name" placeholderTextColor={colors.muted} />
      <TextInput style={styles.input} value={year} onChangeText={(t) => setYear(t.replace(/\D/g, '').slice(0, 4))} placeholder="Year (optional)" placeholderTextColor={colors.muted} keyboardType="number-pad" />
      <View style={styles.chips}>
        {(['movie', 'tv'] as const).map((k) => (
          <Pressable key={k} onPress={() => setKind(k)} style={[styles.chip, kind === k && styles.chipOn]} accessibilityRole="button">
            <Text style={[styles.chipText, kind === k && styles.chipTextOn]}>{k === 'movie' ? 'Film' : 'Series'}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="Your email (optional)" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" />
      <TextInput style={[styles.input, styles.multi]} value={notes} onChangeText={(t) => setNotes(t.slice(0, 1000))} placeholder="Notes (optional)" placeholderTextColor={colors.muted} multiline />
      <Pressable style={[styles.btn, busy && { opacity: 0.6 }]} onPress={onSend} disabled={busy} accessibilityRole="button">
        <Text style={styles.btnText}>{busy ? 'Sending…' : 'Send request'}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  input: { backgroundColor: colors.card, color: colors.text, borderRadius: 12, paddingHorizontal: 16, height: 48, fontSize: 16 },
  multi: { height: 110, paddingTop: 12, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.accent },
  chipText: { color: colors.text, fontWeight: '600' },
  chipTextOn: { color: '#06140e' },
  btn: { backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#06140e', fontWeight: '700', fontSize: 16 },
  thanks: { color: colors.text, fontSize: 18, textAlign: 'center', padding: 24, marginTop: 60 },
  error: { color: colors.danger, textAlign: 'center' },
});
