import { Stack } from 'expo-router';
import { View } from 'react-native';
import { SavedList } from '../../components/SavedList';
import { ScreenHeader, ui } from '../../components/ScreenHeader';

/** Stitch My Likes: header, then the liked titles as rows. */
export default function MyLikes() {
  return (
    <View style={ui.page}>
      <Stack.Screen options={{ title: 'My Likes', headerShown: false }} />
      <ScreenHeader title="My Likes" />
      <SavedList listKey="myLikes" tabs={['All', 'Movies', 'Series', 'Recent']} countLabel="liked" empty="Titles you like appear here." action="play" />
    </View>
  );
}
