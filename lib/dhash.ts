// Perceptual "difference hash": similar-looking images get similar 64-bit hashes,
// even after resizing or re-saving.

export const HASH_W = 9;
export const HASH_H = 8;

/** gray = 9×8 brightness values, row by row. Returns the 64-bit hash as 16 hex characters. */
export function dHash(gray: ArrayLike<number>): string {
  if (gray.length !== HASH_W * HASH_H) throw new Error(`expected ${HASH_W * HASH_H} values`);
  let hash = 0n;
  for (let y = 0; y < HASH_H; y++) {
    for (let x = 0; x < HASH_W - 1; x++) {
      hash = (hash << 1n) | (gray[y * HASH_W + x] > gray[y * HASH_W + x + 1] ? 1n : 0n);
    }
  }
  return hash.toString(16).padStart(16, "0");
}

/** Number of different bits between two hashes (0 = same picture). */
export function hamming(a: string, b: string): number {
  let x = BigInt(`0x${a}`) ^ BigInt(`0x${b}`);
  let count = 0;
  while (x) {
    count += Number(x & 1n);
    x >>= 1n;
  }
  return count;
}

/** Groups of indexes whose hashes are within maxDistance of each other (only groups of 2+). */
export function groupSimilar(hashes: string[], maxDistance: number): number[][] {
  const parent = hashes.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < hashes.length; i++) {
    for (let j = i + 1; j < hashes.length; j++) {
      if (hamming(hashes[i], hashes[j]) <= maxDistance) parent[find(j)] = find(i);
    }
  }
  const groups = new Map<number, number[]>();
  hashes.forEach((_, i) => {
    const root = find(i);
    groups.set(root, [...(groups.get(root) ?? []), i]);
  });
  return [...groups.values()].filter((g) => g.length > 1);
}
