import { Stack } from 'expo-router';
import { View, Pressable } from 'react-native';
import { SavedList } from '../../components/SavedList';
import { ScreenHeader, ui } from '../../components/ScreenHeader';
import { writeList } from '../../lib/store';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../lib/theme';

/** Stitch Watch History: header with a clear action, then the list. */
export default function WatchHistory() {
  return (
    <View style={ui.page}>
      <Stack.Screen options={{ title: 'Watch History', headerShown: false }} />
      <ScreenHeader
        title="Watch History"
        right={
          <Pressable onPress={() => writeList('history', [])} accessibilityRole="button" accessibilityLabel="Clear history" hitSlop={8}>
            <MaterialIcons name="delete-outline" size={22} color={colors.muted} />
          </Pressable>
        }
      />
      <SavedList listKey="history" empty="Titles you open appear here." action="play" />
    </View>
  );
}
