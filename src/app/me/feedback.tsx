import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack } from 'expo-router';
import { sendFeedback } from '../../lib/requests';
import { colors } from '../../lib/theme';

const CATEGORIES = ['Viewing experience', 'Subtitles', 'Download', 'File management', 'Copyright or IP', 'Other'];

export default function Feedback() {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function onSend() {
    if (!message.trim()) { setError('Please write a short message.'); return; }
    setBusy(true);
    setError('');
    try {
      await sendFeedback({ category, message, contact });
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
        <Stack.Screen options={{ title: 'Feedback' }} />
        <Text style={styles.thanks}>Thank you. Your feedback has been sent.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={{ padding: 20, gap: 12 }}>
      <Stack.Screen options={{ title: 'Feedback' }} />
      <Text style={styles.label}>What is it about?</Text>
      <View style={styles.chips}>
        {CATEGORIES.map((c) => (
          <Pressable key={c} onPress={() => setCategory(c)} style={[styles.chip, category === c && styles.chipOn]} accessibilityRole="button">
            <Text style={[styles.chipText, category === c && styles.chipTextOn]}>{c}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput style={[styles.input, styles.multi]} value={message} onChangeText={(t) => setMessage(t.slice(0, 500))} placeholder="Tell us what happened" placeholderTextColor={colors.muted} multiline />
      <Text style={styles.count}>{message.length}/500</Text>
      <TextInput style={styles.input} value={contact} onChangeText={setContact} placeholder="Email or phone, if you want a reply (optional)" placeholderTextColor={colors.muted} />
      <Pressable style={[styles.btn, busy && { opacity: 0.6 }]} onPress={onSend} disabled={busy} accessibilityRole="button">
        <Text style={styles.btnText}>{busy ? 'Sending…' : 'Send feedback'}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  label: { color: colors.text, fontWeight: '700' },
  input: { backgroundColor: colors.card, color: colors.text, borderRadius: 12, paddingHorizontal: 16, height: 48, fontSize: 16 },
  multi: { height: 140, paddingTop: 12, textAlignVertical: 'top' },
  count: { color: colors.muted, fontSize: 12, textAlign: 'right' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.accent },
  chipText: { color: colors.text, fontWeight: '600', fontSize: 13 },
  chipTextOn: { color: '#06140e' },
  btn: { backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#06140e', fontWeight: '700', fontSize: 16 },
  thanks: { color: colors.text, fontSize: 18, textAlign: 'center', padding: 24, marginTop: 60 },
  error: { color: colors.danger, textAlign: 'center' },
});
