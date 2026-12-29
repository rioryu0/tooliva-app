import * as WebBrowser from 'expo-web-browser';

/** Opens an outside link in Chrome's floating window inside MusePlay (Custom Tabs on Android). The user stays in the app. */
export async function openExternal(url: string): Promise<void> {
  try {
    await WebBrowser.openBrowserAsync(url);
  } catch {
    // If no browser can open the link, nothing else to do here.
  }
}
