import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../../components/Text';

import { MaterialIcons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../lib/supabase';
import { colors } from '../../lib/theme';
import { ScreenHeader, ui } from '../../components/ScreenHeader';

type Service = { id: number; name: string };

/** Stitch Submit a title. Needs a signed-in account. The title goes live once the team approves it. */
export default function SubmitTitle() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<'movie' | 'tv'>('movie');
  const [year, setYear] = useState('');
  const [genre, setGenre] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [trailer, setTrailer] = useState('');
  const [picked, setPicked] = useState<Record<number, string>>({});
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    supabase.from('providers').select('id, name').order('name').then(({ data }) => setServices((data ?? []) as Service[]));
  }, []);

  function toggle(id: number) {
    setPicked((p) => {
      const next = { ...p };
      if (id in next) delete next[id];
      else next[id] = '';
      return next;
    });
  }

  async function onSubmit() {
    setError('');
    if (!name.trim()) return setError('Please type the title name.');
    const chosen = Object.keys(picked).map(Number);
    if (chosen.length === 0) return setError('Pick at least one service.');
    if (chosen.some((id) => !/^https:\/\//i.test((picked[id] ?? '').trim()))) return setError('Each service needs a link that starts with https://');
    const yearNum = year.trim() ? Number(year.trim()) : null;
    if (yearNum !== null && (!Number.isInteger(yearNum) || yearNum < 1888 || yearNum > 2100)) return setError('Enter a valid year, or leave it blank.');

    setBusy(true);
    try {
      const { data: session } = await supabase.auth.getSession();
      const userId = session.session?.user.id;
      if (!userId) throw new Error('Please sign in first.');
      const ytMatch = trailer.trim().match(/([A-Za-z0-9_-]{11})/);
      const { data, error: insErr } = await supabase
        .from('titles')
        .insert({
          name: name.trim(),
          kind,
          release_year: yearNum,
          genre: genre.trim() || null,
          synopsis: synopsis.trim() || null,
          trailer_key: ytMatch ? ytMatch[1] : null,
          watch_url: '',
          status: 'pending',
          submitted_by: userId,
        })
        .select('id')
        .single();
      if (insErr) throw new Error(insErr.message);

      const { error: linkErr } = await supabase.from('title_providers').insert(
        chosen.map((id) => ({ title_id: data.id, provider_id: id, url: picked[id].trim() })),
      );
      if (linkErr) throw new Error(linkErr.message);
      setDone(true);
    } catch (e) {
      const text = e instanceof Error ? e.message : 'Could not submit.';
      setError(/row-level|policy/i.test(text) ? 'You have reached the limit of 5 submissions per hour. Try again later.' : text);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={ui.page}>
      <Stack.Screen options={{ title: 'Submit a title', headerShown: false }} />
      <ScreenHeader title="Submit a title" />

      {signedIn === false && (
        <View style={{ flex: 1, padding: 24, gap: 14, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: colors.text, fontSize: 16, textAlign: 'center' }}>Sign in to submit a title.</Text>
          <Pressable onPress={() => router.push('/me/sign-in')} accessibilityRole="button" style={ui.primaryWrap}>
            <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[ui.primary, { paddingHorizontal: 28 }]}>
              <Text style={ui.primaryText}>Sign in</Text>
            </LinearGradient>
          </Pressable>
        </View>
      )}

      {done && (
        <View style={{ padding: 24, marginTop: 40 }}>
          <Text style={{ color: colors.text, fontSize: 18, textAlign: 'center' }}>Thanks! Your submission is with our team. It goes live once it is approved.</Text>
        </View>
      )}

      {signedIn && !done && (
        <ScrollView contentContainerStyle={ui.content}>
          <Text style={ui.muted}>Know a film or series that's missing? Add it here. Our team reviews every submission before it goes live.</Text>
          <View style={{ gap: 6 }}>
            <Text style={ui.label}>Title</Text>
            <TextInput style={ui.input} value={name} onChangeText={setName} placeholder="e.g. the movie or show name" placeholderTextColor={colors.muted} />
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
            <Text style={ui.label}>Release year</Text>
            <TextInput style={ui.input} value={year} onChangeText={(t) => setYear(t.replace(/\D/g, '').slice(0, 4))} placeholder="2026" placeholderTextColor={colors.muted} keyboardType="number-pad" />
          </View>
          <View style={{ gap: 6 }}>
            <Text style={ui.label}>Genre</Text>
            <TextInput style={ui.input} value={genre} onChangeText={setGenre} placeholder="Drama" placeholderTextColor={colors.muted} />
          </View>
          <View style={{ gap: 6 }}>
            <Text style={ui.label}>Synopsis</Text>
            <TextInput style={[ui.input, { height: 100, paddingTop: 12, textAlignVertical: 'top' }]} value={synopsis} onChangeText={(t) => setSynopsis(t.slice(0, 1000))} placeholder="Brief plot summary..." placeholderTextColor={colors.muted} multiline />
          </View>
          <View style={{ gap: 6 }}>
            <Text style={ui.label}>Trailer link (optional, YouTube)</Text>
            <TextInput style={ui.input} value={trailer} onChangeText={setTrailer} placeholder="https://www.youtube.com/watch?v=..." placeholderTextColor={colors.muted} autoCapitalize="none" />
          </View>

          <View style={{ gap: 10 }}>
            <Text style={ui.section}>Where can it be watched?</Text>
            <TextInput style={ui.input} value={query} onChangeText={setQuery} placeholder="Search services, such as Netflix" placeholderTextColor={colors.muted} autoCapitalize="none" />
            <View style={[ui.card, { maxHeight: 260 }]}>
              <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled">
                {services
                  .filter((sv) => sv.name.toLowerCase().includes(query.trim().toLowerCase()))
                  .map((sv) => {
                    const on = sv.id in picked;
                    return (
                      <Pressable key={sv.id} onPress={() => toggle(sv.id)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={[ui.row, { borderBottomWidth: StyleSheet.hairlineWidth }]}>
                        <Text style={[ui.rowText, on && { color: colors.accent, fontWeight: '600' }]}>{sv.name}</Text>
                        <MaterialIcons name={on ? 'check-box' : 'check-box-outline-blank'} size={22} color={on ? colors.accent : colors.muted} />
                      </Pressable>
                    );
                  })}
                {services.filter((sv) => sv.name.toLowerCase().includes(query.trim().toLowerCase())).length === 0 && (
                  <Text style={[ui.muted, { padding: 14 }]}>No service matches that search.</Text>
                )}
              </ScrollView>
            </View>
            {Object.keys(picked).length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {Object.keys(picked).map((id) => {
                  const svc = services.find((x) => x.id === Number(id));
                  return (
                    <Pressable key={id} onPress={() => toggle(Number(id))} accessibilityRole="button" accessibilityLabel={`Remove ${svc?.name ?? 'service'}`} style={[ui.chip, ui.chipOn, { flexDirection: 'row', alignItems: 'center', gap: 6 }]}>
                      <Text style={ui.chipTextOn}>{svc?.name ?? 'Service'}</Text>
                      <MaterialIcons name="close" size={16} color={colors.onAccent} />
                    </Pressable>
                  );
                })}
              </View>
            )}
            {Object.keys(picked).map((id) => {
              const svc = services.find((x) => x.id === Number(id));
              return (
                <TextInput
                  key={id}
                  style={ui.input}
                  value={picked[Number(id)]}
                  onChangeText={(t) => setPicked((p) => ({ ...p, [Number(id)]: t }))}
                  placeholder={`${svc?.name ?? 'Service'} page link (https://)`}
                  placeholderTextColor={colors.muted}
                  autoCapitalize="none"
                />
              );
            })}
          </View>

          <Pressable onPress={onSubmit} disabled={busy} accessibilityRole="button" style={[ui.primaryWrap, busy && { opacity: 0.6 }]}>
            <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={ui.primary}>
              <Text style={ui.primaryText}>{busy ? 'Sending…' : 'Submit for review'}</Text>
            </LinearGradient>
          </Pressable>
          {error ? <Text style={ui.error}>{error}</Text> : null}
        </ScrollView>
      )}
    </View>
  );
}
