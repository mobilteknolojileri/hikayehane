import { screen } from '@testing-library/react-native';
import { processColor } from 'react-native';

import { coverSpec } from '@/shared/lib/cover';
import { renderWithProviders } from '@/test/render';

import { Backdrop } from './backdrop';
import { Cover } from './cover';

const story = { id: 'kislik-ev', title: 'Kışlık Ev', category: 'classic' } as const;
const hidden = { includeHiddenElements: true };

/** react-native-svg hands a fill to native as a processed color brush. */
function brush(color: string) {
  return { type: 0, payload: processColor(color) };
}

/** A gradient stop's color as react-native-svg hands it to native: opaque ARGB in a signed 32-bit integer. */
function opaque(hex: string): number {
  return 0xff000000 | parseInt(hex.slice(1), 16);
}

/** The drawn host elements of one native SVG type. */
function drawn(type: string) {
  return screen.getByTestId('cover', hidden).queryAll((node) => node.type === type);
}

/** The font family of each drawn title line. react-native-svg hands it to native in `font`. */
function titleFonts(): unknown[] {
  return screen
    .getByTestId('cover-title', hidden)
    .queryAll((node) => node.type === 'RNSVGText')
    .map((node) => {
      const font: unknown = node.props.font;
      return typeof font === 'object' && font !== null && 'fontFamily' in font
        ? font.fontFamily
        : undefined;
    });
}

describe('Cover', () => {
  it('is hidden from screen readers', async () => {
    await renderWithProviders(<Cover {...story} width={148} />);

    const cover = screen.getByTestId('cover', hidden);
    // Each prop hides it on one platform: iOS reads the first, Android the second.
    expect(cover).toHaveProp('accessibilityElementsHidden', true);
    expect(cover).toHaveProp('importantForAccessibility', 'no-hide-descendants');
    expect(screen.queryByTestId('cover')).toBeNull();
  });

  it('draws the spec for its id: the figures, the palette gradient, and the title in ink', async () => {
    const spec = coverSpec({ ...story, withTitle: true });
    await renderWithProviders(<Cover {...story} width={148} />);

    expect(spec.figures.length).toBeGreaterThan(0);
    expect(drawn('RNSVGCircle').length + drawn('RNSVGPath').length).toBe(spec.figures.length);

    const [gradient] = drawn('RNSVGLinearGradient');
    expect(gradient?.props.gradient).toEqual([
      0,
      opaque(spec.palette.from),
      1,
      opaque(spec.palette.to),
    ]);

    const lines = drawn('RNSVGText');
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) expect(line).toHaveProp('fill', brush(spec.palette.ink));
  });

  it('draws the title at 120 dp wide', async () => {
    await renderWithProviders(<Cover {...story} width={120} fontFamily="Figtree" />);

    expect(screen.getByTestId('cover-title', hidden)).toBeTruthy();
  });

  it('draws art only below 120 dp wide', async () => {
    await renderWithProviders(<Cover {...story} width={119} />);

    expect(screen.getByTestId('cover', hidden)).toBeTruthy();
    expect(screen.queryByTestId('cover-title', hidden)).toBeNull();
  });

  it('is a square as wide as asked', async () => {
    await renderWithProviders(<Cover {...story} width={148} radius={12} />);

    expect(screen.getByTestId('cover', hidden)).toHaveStyle({ width: 148, height: 148 });
  });

  it('draws the title in the display font unless told otherwise', async () => {
    const { rerender } = await renderWithProviders(<Cover {...story} width={148} />);

    expect(new Set(titleFonts())).toEqual(new Set(['Figtree']));

    await rerender(<Cover {...story} width={148} fontFamily="serif" />);

    expect(new Set(titleFonts())).toEqual(new Set(['serif']));
  });
});

describe('Backdrop', () => {
  it('fills its parent and is hidden from screen readers', async () => {
    await renderWithProviders(<Backdrop from="#2A1763" to="#121212" />);

    const backdrop = screen.getByTestId('backdrop', hidden);
    expect(backdrop).toHaveProp('accessibilityElementsHidden', true);
    expect(backdrop).toHaveProp('importantForAccessibility', 'no-hide-descendants');
    expect(screen.queryByTestId('backdrop')).toBeNull();
    expect(backdrop).toHaveStyle({ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 });
  });
});
