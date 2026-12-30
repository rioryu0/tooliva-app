import { Text as RNText, StyleSheet, type TextProps } from 'react-native';

/**
 * Text that uses the Stitch fonts. Android picks a font by its file name, so the weight
 * is chosen here: headings use Alata, body and labels use Instrument Sans.
 */
export function Text({ style, ...rest }: TextProps) {
  const flat = StyleSheet.flatten(style) ?? {};
  const explicit = flat.fontFamily as string | undefined;
  const size = typeof flat.fontSize === 'number' ? flat.fontSize : 14;
  const weight = String(flat.fontWeight ?? '400');
  let family: string;
  if (explicit) family = explicit;
  else if (size >= 24) family = 'Alata_400Regular';
  else if (weight === '700' || weight === '800' || weight === '900' || weight === 'bold') family = 'InstrumentSans_700Bold';
  else if (weight === '600') family = 'InstrumentSans_600SemiBold';
  else if (weight === '500') family = 'InstrumentSans_500Medium';
  else family = 'InstrumentSans_400Regular';
  // Phone font-size settings never make text bigger than the design, so layouts keep their shape.
  return <RNText maxFontSizeMultiplier={1} {...rest} style={[{ fontFamily: family }, style]} />;
}
