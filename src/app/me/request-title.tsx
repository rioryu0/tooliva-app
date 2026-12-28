import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Text } from '../../components/Text';

import { Stack } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { sendRequest } from '../../lib/requests';
import { colors } from '../../lib/theme';
import { ScreenHeader, ui } from '../../components/ScreenHeader';

/** Stitch Request a title: title, year, type, optional email and notes. */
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

  return (
    <View style={ui.page}>
      <Stack.Screen options={{ title: 'Request a title', headerShown: false }} />
      <ScreenHeader title="Request a title" />
      {done ? (
        <View style={{ padding: 24, marginTop: 40 }}>
          <Text style={{ color: colors.text, fontSize: 18, textAlign: 'center' }}>Thanks! We will look for it and add it if we can.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={ui.content}>
          <Text style={ui.muted}>Can't find a film or series? Tell us and we'll look for it.</Text>
          <View style={{ gap: 6 }}>
            <Text style={ui.label}>Title</Text>
            <TextInput style={ui.input} value={name} onChangeText={setName} placeholder="Enter film or series name" placeholderTextColor={colors.muted} />
          </View>
          <View style={{ gap: 6 }}>
            <Text style={ui.label}>Release year (optional)</Text>
            <TextInput style={ui.input} value={year} onChangeText={(t) => setYear(t.replace(/\D/g, '').slice(0, 4))} placeholder="e.g. 2025" placeholderTextColor={colors.muted} keyboardType="number-pad" />
          </View>
          <View style={{ gap: 6 }}>
            <Text style={ui.label}>Type</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['movie', 'tv'] as const).map((k) => (
                <Pressable key={k} onPress={() => setKind(k)} style={[ui.chip, kind === k && ui.chipOn]} accessibilityRole="button" accessibilityState={{ selected: kind === k }}>
                  <Text style={[ui.chipText, kind === k && ui.chipTextOn]}>{k === 'movie' ? 'Film' : 'Series'}</Text>
                </Pressable>
              ))}
            </View>
          </View>
          <View style={{ gap: 6 }}>
            <Text style={ui.label}>Your email (optional, to tell you when it's added)</Text>
            <TextInput style={ui.input} value={email} onChangeText={setEmail} placeholder="you@domain.com" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" />
          </View>
          <View style={{ gap: 6 }}>
            <Text style={ui.label}>Notes (optional)</Text>
            <TextInput style={[ui.input, { height: 110, paddingTop: 12, textAlignVertical: 'top' }]} value={notes} onChangeText={(t) => setNotes(t.slice(0, 1000))} placeholder="Director, language, or streaming region..." placeholderTextColor={colors.muted} multiline />
          </View>
          <Pressable onPress={onSend} disabled={busy} accessibilityRole="button" style={[ui.primaryWrap, busy && { opacity: 0.6 }]}>
            <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={ui.primary}>
              <Text style={ui.primaryText}>{busy ? 'Sending…' : 'Send request'}</Text>
            </LinearGradient>
          </Pressable>
          {error ? <Text style={ui.error}>{error}</Text> : null}
        </ScrollView>
      )}
    </View>
  );
}
