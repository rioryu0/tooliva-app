import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Text } from './Text';
import { supabase } from '../lib/supabase';
import { openExternal } from '../lib/open';
import { colors } from '../lib/theme';

type Promo = {
  id: number;
  title: string;
  body: string | null;
  link: string | null;
  is_sponsored: boolean;
  image_url: string | null;
  video_url: string | null;
};

/** One live promotion for a slot. Paid ads show a Sponsored label. Renders nothing when none is live. */
export function PromoCard({ slot }: { slot: 'home' | 'browse' }) {
  const [promo, setPromo] = useState<Promo | null>(null);

  useEffect(() => {
    let alive = true;
    supabase
      .from('live_ads')
      .select('id, title, body, link, is_sponsored, image_url, video_url')
      .eq('slot', slot)
      .order('id', { ascending: false })
      .limit(1)
      .then(({ data }) => {
        if (alive) setPromo((data?.[0] as Promo) ?? null);
      });
    return () => {
      alive = false;
    };
  }, [slot]);

  if (!promo) return null;
  return <PromoBody promo={promo} />;
}

function PromoBody({ promo }: { promo: Promo }) {
  const player = useVideoPlayer(promo.video_url ?? null, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  return (
    <Pressable
      style={styles.card}
      disabled={!promo.link || !promo.link.startsWith('http')}
      onPress={() => promo.link && promo.link.startsWith('http') && openExternal(promo.link)}
      accessibilityRole="link"
    >
      {promo.is_sponsored ? <Text style={styles.label}>Sponsored</Text> : null}
      {promo.video_url ? (
        <VideoView player={player} style={styles.media} nativeControls={false} contentFit="cover" />
      ) : promo.image_url ? (
        <Image source={{ uri: promo.image_url }} style={styles.media} resizeMode="cover" />
      ) : null}
      <Text style={styles.title}>{promo.title}</Text>
      {promo.body ? <Text style={styles.body}>{promo.body}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginVertical: 12, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(255,255,255,0.05)', gap: 6 },
  label: { fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', opacity: 0.6 },
  media: { width: '100%', height: 180, borderRadius: 10, backgroundColor: '#000' },
  title: { fontSize: 16, fontWeight: '600', color: colors.text },
  body: { fontSize: 14, opacity: 0.8, color: colors.text },
});
