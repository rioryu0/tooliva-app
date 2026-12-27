import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { colors } from '../../lib/theme';

export default function Verified() {
  useEffect(() => {
    const t = setTimeout(() => router.replace('/me'), 2000);
    return () => clearTimeout(t);
  }, []);
  return (
    <View style={styles.wrap}>
      <Stack.Screen options={{ title: 'Verified' }} />
      <Text style={styles.title}>You're signed in</Text>
      <Text style={styles.text}>Taking you to your Me page…</Text>
      <Pressable style={styles.btn} onPress={() => router.replace('/me')} accessibilityRole="button">
        <Text style={styles.btnText}>Continue to Me</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, padding: 24, gap: 14, justifyContent: 'center', alignItems: 'center' },
  title: { color: colors.text, fontSize: 22, fontWeight: '800' },
  text: { color: colors.muted, textAlign: 'center' },
  btn: { backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 14, paddingHorizontal: 24 },
  btnText: { color: '#06140e', fontWeight: '700' },
});
