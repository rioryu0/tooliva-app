import { View } from 'react-native';
import { Poster } from './Poster';
import type { Title } from '../lib/types';

/** Posters in rows of three. Used for search results and the For you list. */
export function Grid({ titles }: { titles: Title[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 16 }}>
      {titles.map((t) => <Poster key={t.id} title={t} width={108} />)}
    </View>
  );
}
