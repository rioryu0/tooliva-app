import { Redirect, useLocalSearchParams } from 'expo-router';

/** A website watch link opens the title's page in the app, where its Watch buttons are. */
export default function WatchRedirect() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Redirect href={`/title/${id}`} />;
}
