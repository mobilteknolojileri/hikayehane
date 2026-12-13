import { createRandom, hashSeed } from './hash';

describe('hashSeed', () => {
  it('hashes "a" to the FNV-1a reference value', () => {
    expect(hashSeed('a')).toBe(0xe40c292c);
  });

  it('gives the offset basis for an empty seed', () => {
    expect(hashSeed('')).toBe(0x811c9dc5);
  });

  it('hashes the UTF-8 bytes, so Turkish letters match other runtimes', () => {
    expect(hashSeed('çığ')).toBe(0x3572e309);
  });

  it('hashes 3-byte and 4-byte UTF-8 characters like other runtimes', () => {
    // Reference values from FNV-1a 32-bit over `Buffer.from(seed, 'utf8')`.
    expect(hashSeed('€')).toBe(0x298f832b);
    expect(hashSeed('🙂')).toBe(0x57a37a4b);
  });

  it('gives the same number for the same seed', () => {
    expect(hashSeed('fenercinin-son-gecesi')).toBe(hashSeed('fenercinin-son-gecesi'));
    expect(hashSeed('fenercinin-son-gecesi')).not.toBe(hashSeed('tuz-ve-ruzgar'));
  });

  it('stays an unsigned 32-bit integer', () => {
    for (const seed of ['a', 'b', 'uc-elma-bir-yol', '🙂 emoji']) {
      const hash = hashSeed(seed);
      expect(Number.isInteger(hash)).toBe(true);
      expect(hash).toBeGreaterThanOrEqual(0);
      expect(hash).toBeLessThan(2 ** 32);
    }
  });
});

describe('createRandom', () => {
  it('repeats the same sequence for the same seed', () => {
    const a = createRandom(42);
    const b = createRandom(42);
    const first = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(first);
  });

  it('returns numbers from 0 up to but not including 1', () => {
    const random = createRandom(hashSeed('kislik-ev'));
    for (let index = 0; index < 1000; index += 1) {
      const value = random();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
