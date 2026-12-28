/** A short pairing code the receiving phone shows in its QR. The sending phone scans it and connects to the phone that advertises this code. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const PAIR_PREFIX = 'tooliva://pair/';

export function makePairCode(): string {
  let out = '';
  for (let i = 0; i < 6; i++) out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return out;
}

/** The name the receiver advertises. Nearby Connections uses it to show the phone. */
export function advertiseName(code: string): string {
  return `Tooliva-${code}`;
}

let scanned: string | null = null;
export function setScannedPairCode(code: string) { scanned = code; }
export function takeScannedPairCode(): string | null {
  const c = scanned;
  scanned = null;
  return c;
}
