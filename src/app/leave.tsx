import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../lib/theme';
import { getSignedLink } from '../lib/leave';
import { openExternal } from '../lib/open';
import { ScreenHeader, ui } from '../components/ScreenHeader';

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
    <View style={ui.page}>
      <Stack.Screen options={{ title: 'Leaving Tooliva', headerShown: false }} />
      <ScreenHeader title="Leaving Tooliva" />
      <ScrollView contentContainerStyle={ui.content}>
        <View style={[ui.card, { padding: 20, gap: 12 }]}>
          <Text style={{ color: colors.muted, fontSize: 15 }}>You're leaving Tooliva for {provider}</Text>
          <Text style={{ color: colors.text, fontSize: 24, fontWeight: '600' }}>{title}</Text>
          {ep ? <Text style={{ color: colors.accent, fontSize: 15 }}>{ep}</Text> : null}
          <Text style={ui.muted}>
            This opens {kind === 'download' ? 'the download page' : 'the licensed page'} on {provider} in a Chrome window. Tooliva doesn't host, stream or download any video.
          </Text>
          {kind === 'download' && <Text style={ui.muted}>Downloads are provided by each service in its own app.</Text>}
        </View>

        <Pressable onPress={go} disabled={!ready || opening} accessibilityRole="button" style={[ui.primaryWrap, (!ready || opening) && { opacity: 0.6 }]}>
          <LinearGradient colors={[colors.accent, colors.accentDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[ui.primary, { flexDirection: 'row', gap: 8 }]}>
            <MaterialIcons name={kind === 'download' ? 'download' : 'play-arrow'} size={20} color={colors.onAccent} />
            <Text style={ui.primaryText}>
              {!ready ? `Continue in ${left}s` : opening ? 'Opening…' : kind === 'download' ? `Download on ${provider}` : `Watch on ${provider}`}
            </Text>
          </LinearGradient>
        </Pressable>

        <Pressable onPress={() => router.back()} accessibilityRole="button" style={{ alignItems: 'center', paddingVertical: 8 }}>
          <Text style={{ color: colors.muted, fontSize: 15 }}>Back to details</Text>
        </Pressable>
        {error ? <Text style={ui.error}>{error}</Text> : null}
      </ScrollView>
    </View>
  );
}
