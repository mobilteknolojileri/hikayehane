import { SymbolView } from 'expo-symbols';
import { Platform, useWindowDimensions } from 'react-native';

import { renderWithProviders } from '@/test/render';

import { Icon } from './icon';
import { defaultTokens } from './theme';

jest.mock('expo-symbols', () => ({ SymbolView: jest.fn(() => null) }));

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(),
}));

function setFontScale(fontScale: number) {
  jest
    .mocked(useWindowDimensions)
    .mockReturnValue({ width: 390, height: 844, scale: 2, fontScale });
}

const centered = { alignItems: 'center', justifyContent: 'center' } as const;

function lastSymbolProps() {
  const calls = jest.mocked(SymbolView).mock.calls;
  const props = calls.at(-1)?.[0];
  if (props === undefined) throw new Error('SymbolView was not rendered');
  return props;
}

describe('Icon', () => {
  beforeEach(() => {
    jest.mocked(SymbolView).mockClear();
  });

  it('draws the glyph at its size when the system font is at 100%', async () => {
    setFontScale(1);
    await renderWithProviders(<Icon name="discover" size={24} />);

    expect(lastSymbolProps().size).toBe(24);
    expect(lastSymbolProps().style).toEqual([{ width: 24, height: 24, ...centered }, undefined]);
  });

  it('keeps the Android glyph inside its box when the system font is larger', async () => {
    // The Android glyph is text that the system font size scales, so the
    // icon passes a smaller size and keeps the box at the asked size.
    jest.replaceProperty(Platform, 'OS', 'android');
    setFontScale(2);
    await renderWithProviders(<Icon name="discover" size={24} />);

    expect(lastSymbolProps().size).toBe(12);
    expect(lastSymbolProps().style).toEqual([{ width: 24, height: 24, ...centered }, undefined]);
  });

  it('leaves the iOS symbol at its size, since it is an image', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    setFontScale(2);
    await renderWithProviders(<Icon name="discover" size={24} />);

    expect(lastSymbolProps().size).toBe(24);
  });

  it('is hidden from screen readers', async () => {
    setFontScale(1);
    await renderWithProviders(<Icon name="discover" />);

    expect(lastSymbolProps()['aria-hidden']).toBe(true);
  });

  it("tints with the given color, or the theme's text color", async () => {
    setFontScale(1);
    const { rerender } = await renderWithProviders(<Icon name="discover" color="#123456" />);

    expect(lastSymbolProps().tintColor).toBe('#123456');

    await rerender(<Icon name="discover" />);

    expect(lastSymbolProps().tintColor).toBe(defaultTokens.light.text);
  });
});
