import { Stack } from 'expo-router';
import { SavedList } from '../../components/SavedList';
import { colors } from '../../lib/theme';
import { View } from 'react-native';

export default function MyList() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: 'My List' }} />
      <SavedList listKey="myList" empty="Titles you add to My List appear here." />
    </View>
  );
}
