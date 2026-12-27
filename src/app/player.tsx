import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { StatusBar } from 'expo-status-bar';

/** Plays a video file that is already on the phone. Nothing is downloaded or streamed. */
export default function Player() {
  const { uri } = useLocalSearchParams<{ uri: string; name?: string }>();
  const player = useVideoPlayer(uri ?? null, (p) => {
    p.loop = false;
    p.play();
  });

  useEffect(() => () => { /* player is released by the hook */ }, []);

  return (
    <View style={styles.wrap}>
      <StatusBar style="light" />
      <VideoView player={player} style={styles.video} nativeControls allowsPictureInPicture contentFit="contain" />
      <View style={styles.close} onTouchEnd={() => router.back()} accessibilityRole="button" accessibilityLabel="Close player" />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#000' },
  video: { flex: 1 },
  close: { position: 'absolute', top: 0, left: 0, width: 56, height: 56 },
});
