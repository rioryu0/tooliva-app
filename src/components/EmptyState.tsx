import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { colors } from '../lib/theme';

/** Shown when a list has nothing in it yet. Offers a way to start. */
export function EmptyState({ title, text, action = 'Explore titles' }: { title: string; text: string; action?: string }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.text}>{text}</Text>
      <Pressable style={styles.btn} onPress={() => router.push('/search' as never)} accessibilityRole="button">
        <Text style={styles.btnText}>{action}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 10, padding: 32, marginTop: 40 },
  title: { color: colors.text, fontSize: 18, fontWeight: '800', textAlign: 'center' },
  text: { color: colors.muted, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  btn: { marginTop: 8, backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 12, paddingHorizontal: 22 },
  btnText: { color: '#06140e', fontWeight: '700' },
});
