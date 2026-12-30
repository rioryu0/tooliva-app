/** Sharing: the sender starts a hotspot and shows its details in a QR code. The receiver scans it and joins. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const JOIN_PREFIX = 'tooliva://join?';

export type HotspotInfo = { code: string; ssid: string; password: string; port: number };

export function makePairCode(): string {
  let out = '';
  for (let i = 0; i < 6; i++) out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return out;
}

/** The text the sender puts in its QR code. */
export function buildJoinLink(info: HotspotInfo): string {
  return `${JOIN_PREFIX}c=${encodeURIComponent(info.code)}&s=${encodeURIComponent(info.ssid)}&p=${encodeURIComponent(info.password)}&port=${info.port}`;
}

/** Reads a scanned QR code. Returns null if it is not a MusePlay sharing code. */
export function parseJoinLink(data: string): HotspotInfo | null {
  if (!data.startsWith(JOIN_PREFIX)) return null;
  const params: Record<string, string> = {};
  for (const part of data.slice(JOIN_PREFIX.length).split('&')) {
    const eq = part.indexOf('=');
    if (eq > 0) params[part.slice(0, eq)] = decodeURIComponent(part.slice(eq + 1));
  }
  const port = Number(params.port);
  if (!params.c || !params.s || !port) return null;
  return { code: params.c, ssid: params.s, password: params.p ?? '', port };
}

let scanned: HotspotInfo | null = null;
export function setScannedHotspot(info: HotspotInfo) { scanned = info; }
export function takeScannedHotspot(): HotspotInfo | null {
  const h = scanned;
  scanned = null;
  return h;
}
