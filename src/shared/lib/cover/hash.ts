const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/** The UTF-8 bytes of one code point. */
function utf8Bytes(codePoint: number): number[] {
  if (codePoint < 0x80) return [codePoint];
  if (codePoint < 0x800) return [0xc0 | (codePoint >> 6), 0x80 | (codePoint & 0x3f)];
  if (codePoint < 0x10000) {
    return [0xe0 | (codePoint >> 12), 0x80 | ((codePoint >> 6) & 0x3f), 0x80 | (codePoint & 0x3f)];
  }
  return [
    0xf0 | (codePoint >> 18),
    0x80 | ((codePoint >> 12) & 0x3f),
    0x80 | ((codePoint >> 6) & 0x3f),
    0x80 | (codePoint & 0x3f),
  ];
}

/**
 * FNV-1a over the seed's UTF-8 bytes, as an unsigned 32-bit integer. The
 * Worker can compute the same number for the share page's image.
 */
export function hashSeed(seed: string): number {
  let hash = FNV_OFFSET;
  for (const char of seed) {
    for (const byte of utf8Bytes(char.codePointAt(0) ?? 0)) {
      hash = Math.imul(hash ^ byte, FNV_PRIME) >>> 0;
    }
  }
  return hash;
}

/** Mulberry32: a small seeded generator of numbers from 0 up to but not including 1. */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
