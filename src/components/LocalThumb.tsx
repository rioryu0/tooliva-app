import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { colors } from '../lib/theme';

/** A still frame from a local video, taken one second in. Falls back to a movie icon if none can be made. */
export function LocalThumb({ uri, width = 64, height = 64 }: { uri: string; width?: number; height?: number }) {
  const [frame, setFrame] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setFrame(null);
    VideoThumbnails.getThumbnailAsync(uri, { time: 1000, quality: 0.6 })
      .then((res) => { if (alive) setFrame(res.uri); })
      .catch(() => { if (alive) setFrame(null); });
    return () => { alive = false; };
  }, [uri]);

  return (
    <View style={{ width, height, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.cardHigh, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line }}>
      {frame ? <Image source={{ uri: frame }} style={{ width, height }} resizeMode="cover" /> : <MaterialIcons name="movie" size={22} color={colors.muted} />}
    </View>
  );
}
