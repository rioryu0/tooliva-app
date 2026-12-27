import { Stack } from 'expo-router';
import { View } from 'react-native';
import { SavedList } from '../../components/SavedList';
import { colors } from '../../lib/theme';

export default function MyLikes() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: 'My Likes' }} />
      <SavedList listKey="myLikes" empty="Titles you like appear here." />
    </View>
  );
}
