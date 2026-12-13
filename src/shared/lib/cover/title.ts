/** Title sizes in cover units, largest first. */
export const TITLE_SIZES = [18, 15, 12, 10] as const;

/** Space between the title and the cover's edges, in cover units. */
export const TITLE_MARGIN = 8;

/** The estimated width of one letter, in em. Display fonts at 800 run close to it. */
const LETTER_WIDTH = 0.6;
const LINE_WIDTH = 100 - 2 * TITLE_MARGIN;
const ELLIPSIS = '…';
const TRAILING_PUNCTUATION = /[\s,;:.\-–]+$/u;

export interface TitleLayout {
  fontSize: number;
  lines: string[];
}

/** How many letters fit on one line at a size. */
export function lineCapacity(fontSize: number): number {
  return Math.floor(LINE_WIDTH / (fontSize * LETTER_WIDTH));
}

/** The most lines a title takes on the square cover. */
export const MAX_TITLE_LINES = 4;

const length = (text: string) => Array.from(text).length;

/** Splits a word into pieces of at most `capacity` letters. */
function splitWord(word: string, capacity: number): string[] {
  const letters = Array.from(word);
  const pieces: string[] = [];
  for (let start = 0; start < letters.length; start += capacity) {
    pieces.push(letters.slice(start, start + capacity).join(''));
  }
  return pieces;
}

/** Greedy word wrap. Every word must fit on a line. */
function wrap(words: readonly string[], capacity: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const joined = line === '' ? word : `${line} ${word}`;
    if (length(joined) <= capacity) {
      line = joined;
    } else {
      lines.push(line);
      line = word;
    }
  }
  lines.push(line);
  return lines;
}

/** Keeps the first `max` lines and ends the last with an ellipsis. */
function cut(lines: readonly string[], max: number, capacity: number): string[] {
  const kept = lines.slice(0, max);
  const last = (kept.pop() ?? '').replace(TRAILING_PUNCTUATION, '');
  const room = Array.from(last)
    .slice(0, capacity - 1)
    .join('');
  return [...kept, `${room.replace(TRAILING_PUNCTUATION, '')}${ELLIPSIS}`];
}

/**
 * Lays the title out at the largest size where it fits in four lines without
 * splitting a word. If none fits, it uses the smallest
 * size, splits long words, and cuts the overflow with an ellipsis. The case
 * stays as written. A blank title gives null.
 */
export function layoutTitle(title: string): TitleLayout | null {
  const words = title.split(/\s+/u).filter((word) => word !== '');
  if (words.length === 0) return null;

  for (const fontSize of TITLE_SIZES) {
    const capacity = lineCapacity(fontSize);
    if (words.some((word) => length(word) > capacity)) continue;
    const lines = wrap(words, capacity);
    if (lines.length <= MAX_TITLE_LINES) return { fontSize, lines };
  }

  const fontSize = TITLE_SIZES[3];
  const capacity = lineCapacity(fontSize);
  const lines = wrap(
    words.flatMap((word) => splitWord(word, capacity)),
    capacity,
  );
  return {
    fontSize,
    lines: lines.length > MAX_TITLE_LINES ? cut(lines, MAX_TITLE_LINES, capacity) : lines,
  };
}
