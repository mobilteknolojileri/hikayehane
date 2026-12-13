import { screen } from '@testing-library/react-native';
import { processColor } from 'react-native';

import { renderWithProviders } from '@/test/render';

import { PlaybackGlyph } from './playback-glyph';
import { defaultTokens } from './theme';

const hidden = { includeHiddenElements: true };

/** react-native-svg hands a fill to native as a processed color brush. */
function brush(color: string) {
  return { type: 0, payload: processColor(color) };
}

describe('PlaybackGlyph', () => {
  it('is hidden from screen readers', async () => {
    await renderWithProviders(<PlaybackGlyph state="play" />);

    const glyph = screen.getByTestId('playback-glyph', hidden);
    // Each prop hides it on one platform: iOS reads the first, Android the second.
    expect(glyph).toHaveProp('accessibilityElementsHidden', true);
    expect(glyph).toHaveProp('importantForAccessibility', 'no-hide-descendants');
    expect(screen.queryByTestId('playback-glyph')).toBeNull();
  });

  it('draws a solid triangle for play and two solid bars for pause', async () => {
    const { rerender } = await renderWithProviders(<PlaybackGlyph state="play" />);

    expect(screen.getByTestId('playback-glyph-play', hidden)).toBeTruthy();
    expect(screen.queryByTestId('playback-glyph-pause', hidden)).toBeNull();

    await rerender(<PlaybackGlyph state="pause" />);

    expect(screen.getAllByTestId('playback-glyph-pause', hidden)).toHaveLength(2);
    expect(screen.queryByTestId('playback-glyph-play', hidden)).toBeNull();
  });

  it('takes its size in dp', async () => {
    await renderWithProviders(<PlaybackGlyph state="pause" size={36} />);

    expect(screen.getByTestId('playback-glyph', hidden)).toHaveStyle({ width: 36, height: 36 });
  });

  it('fills with the given color, or the theme text color', async () => {
    const { rerender } = await renderWithProviders(<PlaybackGlyph state="play" color="#123456" />);

    expect(screen.getByTestId('playback-glyph-play', hidden)).toHaveProp('fill', brush('#123456'));

    await rerender(<PlaybackGlyph state="play" />);

    expect(screen.getByTestId('playback-glyph-play', hidden)).toHaveProp(
      'fill',
      brush(defaultTokens.light.text),
    );
  });
});
