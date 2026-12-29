import { Redirect } from 'expo-router';

/** Web address on the website that maps to an app screen. Opens the matching screen. */
export default function Page() {
  return <Redirect href="/me/legal/copyright" />;
}
