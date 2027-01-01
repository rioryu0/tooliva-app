import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import { Text } from '../../components/Text';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../lib/theme';

const FAQ = [
  { q: 'Do you host or stream films?', a: 'No. MusePlay is a discovery guide only. When you tap Watch or Download, we send you to the licensed third-party service that carries the title.' },
  { q: 'How long do watch links last?', a: 'Watch links stay active for one hour from first use. Download links are saved to your MusePlay folder.' },
  { q: 'Can I submit a title?', a: 'Yes. Anyone with an account can suggest a film or series with licensed watch links for editorial review.' },
];

/** Stitch "About MusePlay": the intro, how titles are chosen, common questions, and a submit button. */
export default function About() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScreenHeader title="About MusePlay" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.body}>
          MusePlay is a guide to films and series. We list each title with its basic details and send you to the licensed services that carry it. We never host, stream or download video.
        </Text>

        <Text style={styles.sectionTitle}>How titles are chosen</Text>
        <Text style={styles.body}>
          Editors add titles from publicly available information, and visitors can submit titles for review. Nothing goes live until a person approves it.
        </Text>

        <Text style={styles.sectionTitle}>Common questions</Text>
        {FAQ.map((item, i) => {
          const on = open === i;
          return (
            <Pressable key={item.q} onPress={() => setOpen(on ? null : i)} accessibilityRole="button" style={styles.faq}>
              <View style={styles.faqHead}>
                <Text style={styles.faqQ}>{item.q}</Text>
                <MaterialIcons name={on ? 'expand-less' : 'expand-more'} size={22} color={colors.muted} />
              </View>
              {on ? <Text style={styles.faqA}>{item.a}</Text> : null}
            </Pressable>
          );
        })}

        <Pressable onPress={() => router.push('/submit-title')} accessibilityRole="button" style={styles.primary}>
          <Text style={styles.primaryText}>Submit a title</Text>
          <MaterialIcons name="arrow-forward" size={18} color={colors.onAccent} />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 40, gap: 14 },
  sectionTitle: { color: colors.text, fontSize: 20, marginTop: 10 },
  body: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  faq: { borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)', padding: 16, gap: 8 },
  faqHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  faqQ: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '600' },
  faqA: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  primary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12, borderRadius: 999, paddingVertical: 14, backgroundColor: colors.accent },
  primaryText: { color: colors.onAccent, fontSize: 16, fontWeight: '700' },
});
