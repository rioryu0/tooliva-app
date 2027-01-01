import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../components/Text';

import { Stack, router, useLocalSearchParams } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../lib/theme';
import { getSignedLink } from '../lib/leave';
import { openExternal } from '../lib/open';

const WAIT_SECONDS = 5;

/** In-app leaving page, the same as the website's. Says where the user is going, waits, then opens the service in Chrome's floating window. */
export default function Leave() {
  const { id = '', p = '', k = 'watch', e = '', title = 'this title', provider = 'the service', ep = '' } = useLocalSearchParams<{
    id: string; p: string; k: string; e?: string; title?: string; provider?: string; ep?: string;
  }>();
  const kind: 'watch' | 'download' = k === 'download' ? 'download' : 'watch';
  const [left, setLeft] = useState(WAIT_SECONDS);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  async function go() {
    setOpening(true);
    setError('');
    try {
      const url = await getSignedLink({ titleId: id, providerId: Number(p), kind, episodeId: e || undefined });
      await openExternal(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open the link.');
    } finally {
      setOpening(false);
    }
  }

  const ready = left <= 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.bar}>
        <Pressable onPress={() => router.back()} style={styles.round} accessibilityRole="button" accessibilityLabel="Back">
          <MaterialIcons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.barTitle}>External handoff</Text>
        <MaterialIcons name="open-in-new" size={20} color={colors.muted} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { flexGrow: 1, justifyContent: 'center' }]}>
        <Text style={styles.headline}>You're leaving MusePlay for {provider}</Text>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{title}</Text>
          {ep ? <Text style={styles.epText}>{ep}</Text> : null}
          <Text style={styles.body}>
            {kind === 'download' ? 'This opens the download page' : 'This opens the licensed page'} on {provider} in a Chrome window. MusePlay doesn't host or stream any video.
          </Text>
          {kind === 'download' ? <Text style={styles.body}>Licensed downloads are saved to the MusePlay folder on this phone.</Text> : null}
        </View>

        <Pressable onPress={go} disabled={!ready || opening} accessibilityRole="button" style={[styles.primary, (!ready || opening) && { opacity: 0.6 }]}>
          <MaterialIcons name={kind === 'download' ? 'download' : 'play-arrow'} size={20} color={colors.onAccent} />
          <Text style={styles.primaryText}>
            {!ready ? `Continue in ${left}s` : opening ? 'Opening…' : kind === 'download' ? `Download on ${provider}` : `Watch on ${provider}`}
          </Text>
        </Pressable>

        <Pressable onPress={() => router.back()} accessibilityRole="button" style={styles.secondary}>
          <Text style={styles.secondaryText}>Back to details</Text>
        </Pressable>

        <Text style={styles.footnote}>Third-party terms and privacy policies apply once you leave MusePlay.</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardHigh, borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)' },
  barTitle: { color: colors.text, fontSize: 18, fontWeight: '600' },
  content: { paddingHorizontal: 16, paddingTop: 24, paddingBottom: 40, gap: 20 },
  headline: { color: colors.text, fontSize: 28, lineHeight: 34 },
  card: { borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)', padding: 20, gap: 10 },
  cardTitle: { color: colors.text, fontSize: 20, fontWeight: '600' },
  epText: { color: colors.accent, fontSize: 14 },
  body: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  primary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, paddingVertical: 14, backgroundColor: colors.accent },
  primaryText: { color: colors.onAccent, fontSize: 16, fontWeight: '700' },
  secondary: { alignItems: 'center', paddingVertical: 12, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(44,49,58,0.9)', backgroundColor: colors.cardHigh },
  secondaryText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  footnote: { color: colors.muted, fontSize: 12, textAlign: 'center', lineHeight: 18 },
  error: { color: colors.danger, fontSize: 13, textAlign: 'center' },
});
