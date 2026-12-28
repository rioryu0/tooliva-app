import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { router } from 'expo-router';
import { useVideoPlayer } from 'expo-video';
import { getMini, setMini, subscribeMini, type Mini } from '../lib/miniplayer';
import { colors } from '../lib/theme';

/** A small player docked above the tab bar. It keeps playing while the user browses. Tap it to go back to full screen. */
export function MiniPlayer({ bottom }: { bottom: number }) {
  const [mini, setLocal] = useState<Mini>(getMini());
  useEffect(() => subscribeMini(setLocal), []);
  if (!mini) return null;
  return (
    <View style={[styles.wrap, { bottom }]}>
      <Docked key={mini.uri} mini={mini} />
    </View>
  );
}

function Docked({ mini }: { mini: NonNullable<Mini> }) {
  const player = useVideoPlayer(mini.uri, (p) => {
    p.currentTime = mini.time;
    p.play();
  });
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    const sub = player.addListener('playingChange', ({ isPlaying }) => setPlaying(isPlaying));
    return () => sub.remove();
  }, [player]);

  function expand() {
    const time = player.currentTime;
    setMini(null);
    router.push({ pathname: '/player', params: { uri: mini.uri, name: mini.name, t: String(time) } });
  }

  return (
    <View style={styles.card}>
      <Pressable style={styles.title} onPress={expand} accessibilityRole="button" accessibilityLabel="Open full screen">
        <Text style={styles.name} numberOfLines={1}>{mini.name}</Text>
        <Text style={styles.hint}>Tap to expand</Text>
      </Pressable>
      <Pressable style={styles.btn} onPress={() => (playing ? player.pause() : player.play())} accessibilityRole="button" accessibilityLabel={playing ? 'Pause' : 'Play'}>
        <Text style={styles.btnText}>{playing ? 'Pause' : 'Play'}</Text>
      </Pressable>
      <Pressable style={styles.btn} onPress={() => { player.pause(); setMini(null); }} accessibilityRole="button" accessibilityLabel="Close mini player">
        <Text style={styles.btnText}>✕</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 10, right: 10 },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 16,
    backgroundColor: 'rgba(27,30,35,0.92)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.16)',
  },
  title: { flex: 1 },
  name: { color: colors.text, fontWeight: '700' },
  hint: { color: colors.muted, fontSize: 11 },
  btn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.card },
  btnText: { color: colors.text, fontWeight: '600' },
});
