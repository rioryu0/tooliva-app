import { Stack } from 'expo-router';
import { View } from 'react-native';
import { SavedList } from '../../components/SavedList';
import { ScreenHeader, ui } from '../../components/ScreenHeader';

/** Stitch My List: header, then the saved titles as rows. */
export default function MyList() {
  return (
    <View style={ui.page}>
      <Stack.Screen options={{ title: 'My List', headerShown: false }} />
      <ScreenHeader title="My List" />
      <SavedList listKey="myList" tabs={['All', 'Movies', 'Series', 'Downloaded']} countLabel="saved" empty="Titles you add to My List appear here." />
    </View>
  );
}
