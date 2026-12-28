import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Text } from '../../components/Text';

import { Stack } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { sendFeedback } from '../../lib/requests';
import { colors } from '../../lib/theme';
import { ScreenHeader, ui } from '../../components/ScreenHeader';

const CATEGORIES = ['Viewing Experience', 'Subtitles', 'Download', 'File Management', 'Copyright or IP', 'Other'];
/** Text shown on each chip. Stored values stay the same. */
const CATEGORY_LABEL: Record<string, string> = { 'Copyright or IP': 'Infringement of my copyright or IP' };

/** Stitch Feedback: topic chips, optional notes, optional contact, send. */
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

  return (
    <View style={ui.page}>
      <Stack.Screen options={{ title: 'Feedback', headerShown: false }} />
      <ScreenHeader title="Feedback" />
      {done ? (
        <View style={{ padding: 24, marginTop: 40 }}>
          <Text style={{ color: colors.text, fontSize: 18, textAlign: 'center' }}>Thank you. Your feedback has been sent.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={ui.content}>
          <View style={{ gap: 10 }}>
            <Text style={ui.section}>What's your feedback about?</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {CATEGORIES.map((c) => {
                const on = category === c;
                return (
                  <Pressable key={c} onPress={() => setCategory(c)} style={[ui.chip, on && ui.chipOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                    <Text style={[ui.chipText, on && ui.chipTextOn]}>{CATEGORY_LABEL[c] ?? c}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={ui.section}>Tell us a little more (optional)</Text>
            <TextInput
              style={[ui.input, { height: 140, paddingTop: 12, textAlignVertical: 'top' }]}
              value={message}
              onChangeText={(t) => setMessage(t.slice(0, 500))}
              placeholder="Please describe the issue in detail."
              placeholderTextColor={colors.muted}
              multiline
            />
            <Text style={[ui.rowMuted, { textAlign: 'right' }]}>{message.length}/500</Text>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={ui.section}>Can we get back to you? (optional)</Text>
            <TextInput style={ui.input} value={contact} onChangeText={setContact} placeholder="Email or phone number" placeholderTextColor={colors.muted} />
          </View>

          <Pressable onPress={onSend} disabled={busy} accessibilityRole="button" style={[ui.primaryWrap, busy && { opacity: 0.6 }]}>
            <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={ui.primary}>
              <Text style={ui.primaryText}>{busy ? 'Sending…' : 'Submit'}</Text>
            </LinearGradient>
          </Pressable>
          {error ? <Text style={ui.error}>{error}</Text> : null}
        </ScrollView>
      )}
    </View>
  );
}
