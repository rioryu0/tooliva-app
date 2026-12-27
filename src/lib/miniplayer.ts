/** The video that is docked at the bottom while the user browses. Kept outside React so it survives screen changes. */
export type Mini = { uri: string; name: string; time: number } | null;

let current: Mini = null;
const listeners = new Set<(m: Mini) => void>();

export function getMini(): Mini {
  return current;
}

export function setMini(next: Mini): void {
  current = next;
  listeners.forEach((fn) => fn(next));
}

export function subscribeMini(fn: (m: Mini) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
