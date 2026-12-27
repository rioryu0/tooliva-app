import { Stack } from 'expo-router';
import { colors } from '../../lib/theme';

export default function MeLayout() {
  return <Stack screenOptions={{ headerShown: true, headerStyle: { backgroundColor: colors.bg }, headerTintColor: colors.text, headerTitleStyle: { color: colors.text }, contentStyle: { backgroundColor: colors.bg } }} />;
}
