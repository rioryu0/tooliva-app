import { StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { DOWNLOAD_NOTE, LEGAL_LINES } from '../lib/legal';
import { colors } from '../lib/theme';

/** The required legal lines. Shown in Settings > About and at the bottom of the Me page. */
export function LegalLines() {
  return (
    <View style={styles.wrap}>
      {LEGAL_LINES.map((line) => <Text key={line} style={styles.line}>{line}</Text>)}
      <Text style={styles.line}>{DOWNLOAD_NOTE}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6, padding: 16 },
  line: { color: colors.muted, fontSize: 12, textAlign: 'center' },
});
