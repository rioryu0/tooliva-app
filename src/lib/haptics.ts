import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const HAPTICS_KEY = 'tooliva.haptics';

/** Turns the tiny vibration on taps on or off. On by default. */
export async function hapticsOn(): Promise<boolean> {
  return (await AsyncStorage.getItem(HAPTICS_KEY)) !== 'off';
}

/** A light tap, if haptics are on. */
export async function tap(style: 'light' | 'medium' | 'select' = 'light'): Promise<void> {
  if (!(await hapticsOn())) return;
  if (style === 'select') await Haptics.selectionAsync().catch(() => {});
  else await Haptics.impactAsync(style === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}
