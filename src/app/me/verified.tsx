import { SafeAreaView } from 'react-native-safe-area-context';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../../components/Text';

import { Stack, router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../lib/theme';

/** Stitch verified screen. Moves on to the Me page after a short pause. */
export default function Verified() {
  useEffect(() => {
    const t = setTimeout(() => router.replace('/me'), 2000);
    return () => clearTimeout(t);
  }, []);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
    <View style={{ flex: 1, backgroundColor: colors.bg, padding: 24, gap: 14, justifyContent: 'center', alignItems: 'center' }}>
      <Stack.Screen options={{ title: 'Verified', headerShown: false }} />
      <View style={{ width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(46,229,157,0.15)', borderWidth: 1, borderColor: 'rgba(46,229,157,0.6)' }}>
        <MaterialIcons name="check" size={36} color={colors.accent} />
      </View>
      <Text style={{ color: colors.text, fontSize: 24, fontWeight: '600' }}>Verified</Text>
      <Text style={{ color: colors.muted, textAlign: 'center', fontSize: 14 }}>You're signed in. Taking you to your account.</Text>
      <Pressable onPress={() => router.replace('/me')} accessibilityRole="button" style={{ backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 12, paddingHorizontal: 24 }}>
        <Text style={{ color: colors.onAccent, fontWeight: '700' }}>Continue to Hub</Text>
      </Pressable>
    </View>
    </SafeAreaView>
  );
}
