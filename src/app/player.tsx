import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { StatusBar } from 'expo-status-bar';
import * as ScreenOrientation from 'expo-screen-orientation';
import { setMini } from '../lib/miniplayer';

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

/** Plays a video file that is already on the phone. Nothing is downloaded or streamed. Opens in landscape. */
export default function Player() {
  const { uri, name, t } = useLocalSearchParams<{ uri: string; name?: string; t?: string }>();
  const player = useVideoPlayer(uri ?? null, (p) => {
    p.loop = false;
    if (t) p.currentTime = Number(t) || 0;
    p.play();
  });

  const [speedIndex, setSpeedIndex] = useState(1);
  const [fill, setFill] = useState(false);
  const [locked, setLocked] = useState(false);
  const [landscape, setLandscape] = useState(true);

  // Opens in landscape, and gives the rotation back when the player closes.
  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {});
    return () => {
      ScreenOrientation.unlockAsync().catch(() => {});
    };
  }, []);

  function cycleSpeed() {
    const next = (speedIndex + 1) % SPEEDS.length;
    setSpeedIndex(next);
    player.playbackRate = SPEEDS[next];
  }

  function toggleRotate() {
    const next = !landscape;
    setLandscape(next);
    ScreenOrientation.lockAsync(next ? ScreenOrientation.OrientationLock.LANDSCAPE : ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
  }

  // Docks the video at the bottom so it keeps playing while the user browses.
  function minimise() {
    setMini({ uri: uri ?? '', name: name ?? 'Video', time: player.currentTime });
    router.back();
  }

  if (locked) {
    return (
      <View style={styles.wrap}>
        <StatusBar hidden />
        <VideoView player={player} style={styles.video} contentFit={fill ? 'cover' : 'contain'} />
        <Pressable style={styles.lockBtn} onPress={() => setLocked(false)} accessibilityRole="button" accessibilityLabel="Unlock controls">
          <Text style={styles.btnText}>Tap to unlock</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <StatusBar style="light" />
      <VideoView player={player} style={styles.video} nativeControls allowsPictureInPicture contentFit={fill ? 'cover' : 'contain'} />
      <View style={styles.close} onTouchEnd={() => router.back()} accessibilityRole="button" accessibilityLabel="Close player" />
      <View style={styles.topRight}>
        <Pressable style={styles.chip} onPress={minimise} accessibilityRole="button" accessibilityLabel="Minimise and keep playing">
          <Text style={styles.btnText}>Minimise</Text>
        </Pressable>
      </View>
      <View style={styles.topLeft}>
        <Pressable style={styles.chip} onPress={cycleSpeed} accessibilityRole="button" accessibilityLabel="Change playback speed">
          <Text style={styles.btnText}>{SPEEDS[speedIndex]}x</Text>
        </Pressable>
        <Pressable style={styles.chip} onPress={() => setFill((f) => !f)} accessibilityRole="button" accessibilityLabel="Fit or fill the picture">
          <Text style={styles.btnText}>{fill ? 'Fill' : 'Fit'}</Text>
        </Pressable>
        <Pressable style={styles.chip} onPress={toggleRotate} accessibilityRole="button" accessibilityLabel="Rotate">
          <Text style={styles.btnText}>Rotate</Text>
        </Pressable>
        <Pressable style={styles.chip} onPress={() => setLocked(true)} accessibilityRole="button" accessibilityLabel="Lock controls">
          <Text style={styles.btnText}>Lock</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#000' },
  video: { flex: 1 },
  close: { position: 'absolute', top: 0, left: 0, width: 56, height: 56, opacity: 0 },
  topRight: { position: 'absolute', top: 12, right: 12 },
  topLeft: { position: 'absolute', top: 56, left: 12, gap: 8 },
  chip: { backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  lockBtn: { position: 'absolute', bottom: 24, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 10 },
  btnText: { color: '#f2f2f2', fontSize: 12, fontWeight: '600' },
});
