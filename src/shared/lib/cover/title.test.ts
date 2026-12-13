import { layoutTitle, lineCapacity, MAX_TITLE_LINES } from './title';

const LONG_80 =
  'Pazar sabahları babamla balığa çıktığımız mavi kayığın son yolculuğu ve dönüşü'.padEnd(80, '!');
const WORD_40 = 'a'.repeat(40);

function expectWithinCapacity(layout: { fontSize: number; lines: readonly string[] }) {
  for (const line of layout.lines) {
    expect(Array.from(line).length).toBeLessThanOrEqual(lineCapacity(layout.fontSize));
  }
}

describe('lineCapacity', () => {
  it('fits 84 units of letters at 0.6 em each', () => {
    expect(lineCapacity(18)).toBe(7);
    expect(lineCapacity(15)).toBe(9);
    expect(lineCapacity(12)).toBe(11);
    expect(lineCapacity(10)).toBe(14);
  });
});

describe('MAX_TITLE_LINES', () => {
  it('allows four lines', () => {
    expect(MAX_TITLE_LINES).toBe(4);
  });
});

describe('layoutTitle', () => {
  it('uses the largest size that fits', () => {
    expect(layoutTitle('Kışlık Ev')).toEqual({ fontSize: 18, lines: ['Kışlık', 'Ev'] });
    expect(layoutTitle('Otogarda Bir Sabah')).toEqual({
      fontSize: 15,
      lines: ['Otogarda', 'Bir Sabah'],
    });
  });

  it('keeps the case as written and collapses spaces', () => {
    expect(layoutTitle('  iyi   GECE  ')).toEqual({
      fontSize: 18,
      lines: ['iyi', 'GECE'],
    });
  });

  it('cuts an 80-character title to the line limit and ends it with an ellipsis', () => {
    expect(LONG_80).toHaveLength(80);
    const layout = layoutTitle(LONG_80);
    expect(layout).not.toBeNull();
    if (layout === null) return;
    expect(layout.fontSize).toBe(10);
    expect(layout.lines).toHaveLength(MAX_TITLE_LINES);
    expect(layout.lines.at(-1)).toMatch(/[^\s,]…$/);
    expectWithinCapacity(layout);
  });

  it('does not add an ellipsis when the title fits', () => {
    const title = 'Kuyudaki Ay ve Bir Avuç Yıldızın Hikâyesi';
    const layout = layoutTitle(title);
    expect(layout).not.toBeNull();
    if (layout === null) return;
    expect(layout.lines.join(' ')).toBe(title);
    expect(layout.lines.join('')).not.toContain('…');
    expectWithinCapacity(layout);
  });

  it('splits a word longer than a line', () => {
    const layout = layoutTitle(WORD_40);
    expect(layout).not.toBeNull();
    if (layout === null) return;
    expect(layout.fontSize).toBe(10);
    expect(layout.lines.join('')).toBe(WORD_40);
    expectWithinCapacity(layout);
  });

  it('drops a trailing comma before the ellipsis', () => {
    const words = ['a', 'b', 'c'].map((letter) => `${letter.repeat(13)},`);
    const layout = layoutTitle([...words, `${'d'.repeat(12)},`, 'eeee'].join(' '));
    expect(layout?.lines).toEqual([...words, `${'d'.repeat(12)}…`]);
  });

  it('gives no title for a blank string', () => {
    expect(layoutTitle(' \n ')).toBeNull();
  });
});
