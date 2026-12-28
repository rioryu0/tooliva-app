import { Tabs } from 'expo-router';
import { GlassTabBar } from '../../components/GlassTabBar';

/** Order matters: Home, Search, Collections, Downloads, Me. */
export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <GlassTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="search" options={{ title: 'Search' }} />
      <Tabs.Screen name="collections" options={{ title: 'Collections' }} />
      <Tabs.Screen name="downloads" options={{ title: 'Downloads' }} />
      <Tabs.Screen name="me" options={{ title: 'Hub' }} />
    </Tabs>
  );
}
