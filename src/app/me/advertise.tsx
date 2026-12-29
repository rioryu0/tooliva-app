import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Text } from '../../components/Text';

import { Stack } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ScreenHeader, ui } from '../../components/ScreenHeader';
import { supabase } from '../../lib/supabase';
import { colors } from '../../lib/theme';

const PLACES = [
  { key: 'home', label: 'Home page' },
  { key: 'browse', label: 'Browse page' },
] as const;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Advertise with us: same request as the website form. An admin reviews it before anything goes live. */
export default function Advertise() {
  const [business, setBusiness] = useState('');
  const [email, setEmail] = useState('');
  const [headline, setHeadline] = useState('');
  const [message, setMessage] = useState('');
  const [link, setLink] = useState('');
  const [slot, setSlot] = useState<'home' | 'browse'>('home');
  const [budget, setBudget] = useState('');
  const [starts, setStarts] = useState('');
  const [ends, setEnds] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function send() {
    setError('');
    if (!business.trim()) return setError('Please add your business name.');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Please add a valid contact email.');
    if (!headline.trim()) return setError('Please add a headline.');
    if (starts && !DATE.test(starts)) return setError('Start date must look like 2027-01-31.');
    if (ends && !DATE.test(ends)) return setError('End date must look like 2027-01-31.');
    setBusy(true);
    const { error: err } = await supabase.from('ads').insert({
      image_url: null,
      video_url: null,
      business_name: business.trim(),
      contact_email: email.trim(),
      title: headline.trim(),
      body: message.trim() || null,
      link: link.trim() || null,
      slot,
      budget_ngn: budget ? Number(budget) : null,
      starts_on: starts || null,
      ends_on: ends || null,
      is_sponsored: true,
      status: 'requested',
      paid: false,
    });
    setBusy(false);
    if (err) setError('Your request could not be sent. Please try again.');
    else setDone(true);
  }

  return (
    <View style={ui.page}>
      <Stack.Screen options={{ title: 'Advertise with us', headerShown: false }} />
      <ScreenHeader title="Advertise with us" />
      {done ? (
        <View style={{ padding: 24, marginTop: 40, gap: 12 }}>
          <Text style={{ color: colors.text, fontSize: 18, textAlign: 'center' }}>Thank you. We've received your request.</Text>
          <Text style={[ui.muted, { textAlign: 'center' }]}>We'll contact you at the email you gave us.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled">
          <Text style={ui.muted}>Send us your details. We review every request before anything goes live. Paid ads are labelled Sponsored.</Text>
          {error ? <Text style={{ color: colors.danger ?? '#ff6b6b', fontSize: 15 }} accessibilityRole="alert">{error}</Text> : null}

          <View style={{ gap: 8 }}>
            <Text style={ui.label}>Business name</Text>
            <TextInput style={ui.input} value={business} onChangeText={setBusiness} maxLength={120} placeholder="Your business" placeholderTextColor={colors.muted} />
          </View>
          <View style={{ gap: 8 }}>
            <Text style={ui.label}>Contact email</Text>
            <TextInput style={ui.input} value={email} onChangeText={setEmail} maxLength={200} keyboardType="email-address" autoCapitalize="none" placeholder="you@business.com" placeholderTextColor={colors.muted} />
          </View>
          <View style={{ gap: 8 }}>
            <Text style={ui.label}>Headline</Text>
            <TextInput style={ui.input} value={headline} onChangeText={setHeadline} maxLength={80} placeholder="Short and clear" placeholderTextColor={colors.muted} />
          </View>
          <View style={{ gap: 8 }}>
            <Text style={ui.label}>Short message (optional)</Text>
            <TextInput style={ui.input} value={message} onChangeText={setMessage} maxLength={200} placeholder="One line about your offer" placeholderTextColor={colors.muted} />
          </View>
          <View style={{ gap: 8 }}>
            <Text style={ui.label}>Link to your site (optional)</Text>
            <TextInput style={ui.input} value={link} onChangeText={setLink} maxLength={300} autoCapitalize="none" keyboardType="url" placeholder="https://" placeholderTextColor={colors.muted} />
          </View>

          <View style={{ gap: 8 }}>
            <Text style={ui.label}>Where should it show?</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {PLACES.map((p) => (
                <Pressable key={p.key} onPress={() => setSlot(p.key)} accessibilityRole="button" accessibilityState={{ selected: slot === p.key }} style={[ui.chip, slot === p.key && { backgroundColor: colors.accent }]}>
                  <Text style={{ color: slot === p.key ? colors.onAccent : colors.muted, fontWeight: '600' }}>{p.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={ui.label}>Budget in naira (optional)</Text>
            <TextInput style={ui.input} value={budget} onChangeText={(v) => setBudget(v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder="0" placeholderTextColor={colors.muted} />
          </View>
          <View style={{ gap: 8 }}>
            <Text style={ui.label}>Start date (optional)</Text>
            <TextInput style={ui.input} value={starts} onChangeText={setStarts} placeholder="2027-01-31" placeholderTextColor={colors.muted} />
          </View>
          <View style={{ gap: 8 }}>
            <Text style={ui.label}>End date (optional)</Text>
            <TextInput style={ui.input} value={ends} onChangeText={setEnds} placeholder="2027-02-28" placeholderTextColor={colors.muted} />
          </View>

          <Pressable onPress={send} disabled={busy} accessibilityRole="button" style={[ui.primaryWrap, busy && { opacity: 0.6 }]}>
            <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={ui.primary}>
              <Text style={ui.primaryText}>{busy ? 'Sending…' : 'Send request'}</Text>
            </LinearGradient>
          </Pressable>
        </ScrollView>
      )}
    </View>
  );
}
