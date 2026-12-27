import { View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { BANNER_ID } from '../lib/ads';

/** A banner ad placed between rows or list items. */
export function AdBanner() {
  return (
    <View style={{ alignItems: 'center', marginVertical: 12 }}>
      <BannerAd unitId={BANNER_ID} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} requestOptions={{ requestNonPersonalizedAdsOnly: false }} />
    </View>
  );
}
