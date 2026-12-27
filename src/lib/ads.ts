import { Platform } from 'react-native';
import mobileAds, { AdsConsent, AdsConsentStatus, TestIds } from 'react-native-google-mobile-ads';

/**
 * AdMob ad units. In development the test IDs from Google are used, so you never click real ads.
 * Set the real IDs in .env before release:
 * EXPO_PUBLIC_ADMOB_BANNER_ANDROID=ca-app-pub-xxxx/yyyy
 */
export const BANNER_ID = __DEV__
  ? TestIds.BANNER
  : (process.env.EXPO_PUBLIC_ADMOB_BANNER_ANDROID ?? TestIds.BANNER);

let started: Promise<void> | null = null;

/**
 * Asks for consent first (UK and EU users see Google's consent form), then starts AdMob.
 * Ads only load when consent allows it.
 */
export function startAds(): Promise<void> {
  if (Platform.OS !== 'android') return Promise.resolve();
  if (!started) {
    started = (async () => {
      try {
        await AdsConsent.requestInfoUpdate();
        await AdsConsent.loadAndShowConsentFormIfRequired();
        const info = await AdsConsent.getConsentInfo();
        if (info.canRequestAds || info.status === AdsConsentStatus.OBTAINED || info.status === AdsConsentStatus.NOT_REQUIRED) {
          await mobileAds().initialize();
        }
      } catch {
        // If consent fails, no personalised ads load. The app keeps working.
      }
    })();
  }
  return started;
}
