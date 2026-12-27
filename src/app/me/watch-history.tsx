import { Stack } from 'expo-router';
import { View } from 'react-native';
import { SavedList } from '../../components/SavedList';
import { colors } from '../../lib/theme';

export default function WatchHistory() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: 'Watch History' }} />
      <SavedList listKey="history" empty="Titles you open appear here." />
    </View>
  );
}
