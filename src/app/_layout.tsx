import { useFonts } from 'expo-font';
import { Alata_400Regular } from '@expo-google-fonts/alata';
import { InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold, InstrumentSans_700Bold } from '@expo-google-fonts/instrument-sans';
import { SplineSansMono_500Medium } from '@expo-google-fonts/spline-sans-mono';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as NavigationBar from 'expo-navigation-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { colors } from '../lib/theme';
import { FirstLaunch } from '../components/FirstLaunch';
import { MiniPlayer } from '../components/MiniPlayer';
import { startAds } from '../lib/ads';
import { listenForTaps, registerForPush } from '../lib/push';
import { listenForLiveNotices } from '../lib/liveNotices';

function Shell() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style="light" />
      <FirstLaunch />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="title/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="player" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
      </Stack>
      {/* Sits just above the tab bar. Adjust the 74 if it overlaps on your phone. */}
      <MiniPlayer bottom={insets.bottom + 74} />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Alata_400Regular,
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
    InstrumentSans_700Bold,
    SplineSansMono_500Medium,
  });

  // Registers the phone for push notifications after the first-launch screen.
  useEffect(() => {
    registerForPush().catch(() => {});
    const stopTaps = listenForTaps();
    const stopLive = listenForLiveNotices();
    return () => {
      stopTaps();
      stopLive();
    };
  }, []);

  useEffect(() => {
    startAds();
  }, []);

  useEffect(() => {
    // Full screen: hide only the navigation buttons at the bottom. The status bar stays visible.
    if (Platform.OS === 'android') {
      NavigationBar.setVisibilityAsync('hidden').catch(() => {});
    }
  }, []);

  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <Shell />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
