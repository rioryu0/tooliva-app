import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { colors } from '../../lib/theme';

type Service = { id: number; name: string };

/** Sends a title for review. Needs a signed-in account. The title goes live once the team approves it. */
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

  if (signedIn === false) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: 'Submit a title' }} />
        <Text style={styles.text}>Sign in to submit a title.</Text>
        <Pressable style={styles.btn} onPress={() => router.push('/me/sign-in')} accessibilityRole="button">
          <Text style={styles.btnText}>Sign in</Text>
        </Pressable>
      </View>
    );
  }

  if (done) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: 'Submit a title' }} />
        <Text style={styles.text}>Thanks! Your submission is with our team. It goes live once it is approved.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={{ padding: 20, gap: 12 }}>
      <Stack.Screen options={{ title: 'Submit a title' }} />
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Title name" placeholderTextColor={colors.muted} />
      <View style={styles.chips}>
        {(['movie', 'tv'] as const).map((k) => (
          <Pressable key={k} onPress={() => setKind(k)} style={[styles.chip, kind === k && styles.chipOn]} accessibilityRole="button">
            <Text style={[styles.chipText, kind === k && styles.chipTextOn]}>{k === 'movie' ? 'Film' : 'Series'}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput style={styles.input} value={year} onChangeText={(t) => setYear(t.replace(/\D/g, '').slice(0, 4))} placeholder="Year" placeholderTextColor={colors.muted} keyboardType="number-pad" />
      <TextInput style={styles.input} value={genre} onChangeText={setGenre} placeholder="Genre, such as Drama" placeholderTextColor={colors.muted} />
      <TextInput style={[styles.input, styles.multi]} value={synopsis} onChangeText={(t) => setSynopsis(t.slice(0, 1000))} placeholder="Synopsis" placeholderTextColor={colors.muted} multiline />
      <TextInput style={styles.input} value={trailer} onChangeText={setTrailer} placeholder="YouTube trailer link (optional)" placeholderTextColor={colors.muted} autoCapitalize="none" />

      <Text style={styles.label}>Where can it be watched?</Text>
      <View style={styles.chips}>
        {services.map((s) => (
          <Pressable key={s.id} onPress={() => toggle(s.id)} style={[styles.chip, s.id in picked && styles.chipOn]} accessibilityRole="button">
            <Text style={[styles.chipText, s.id in picked && styles.chipTextOn]}>{s.name}</Text>
          </Pressable>
        ))}
      </View>
      {Object.keys(picked).map((id) => {
        const svc = services.find((s) => s.id === Number(id));
        return (
          <TextInput
            key={id}
            style={styles.input}
            value={picked[Number(id)]}
            onChangeText={(t) => setPicked((p) => ({ ...p, [Number(id)]: t }))}
            placeholder={`${svc?.name ?? 'Service'} page link (https://)`}
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
          />
        );
      })}

      <Pressable style={[styles.btn, busy && { opacity: 0.6 }]} onPress={onSubmit} disabled={busy} accessibilityRole="button">
        <Text style={styles.btnText}>{busy ? 'Sending…' : 'Submit for review'}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, backgroundColor: colors.bg, padding: 24, gap: 14, justifyContent: 'center', alignItems: 'center' },
  input: { backgroundColor: colors.card, color: colors.text, borderRadius: 12, paddingHorizontal: 16, height: 48, fontSize: 16 },
  multi: { height: 110, paddingTop: 12, textAlignVertical: 'top' },
  label: { color: colors.text, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.accent },
  chipText: { color: colors.text, fontWeight: '600' },
  chipTextOn: { color: '#06140e' },
  btn: { backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 14, alignItems: 'center', paddingHorizontal: 24 },
  btnText: { color: '#06140e', fontWeight: '700', fontSize: 16 },
  text: { color: colors.text, fontSize: 16, textAlign: 'center' },
  error: { color: colors.danger, textAlign: 'center' },
});
