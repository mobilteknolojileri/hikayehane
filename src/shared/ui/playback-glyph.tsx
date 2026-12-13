import { View, type ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from './theme';

// Paths in a 24-unit box. The triangle sits a little right of center, so it looks centered.
const PLAY = 'M8.5 5.5v13l10-6.5z';
// Two 4 by 14 bars with 1.5-unit corners.
const PAUSE_BARS = [
  'M7.5 5h1a1.5 1.5 0 0 1 1.5 1.5v11a1.5 1.5 0 0 1-1.5 1.5h-1a1.5 1.5 0 0 1-1.5-1.5v-11a1.5 1.5 0 0 1 1.5-1.5z',
  'M15.5 5h1a1.5 1.5 0 0 1 1.5 1.5v11a1.5 1.5 0 0 1-1.5 1.5h-1a1.5 1.5 0 0 1-1.5-1.5v-11a1.5 1.5 0 0 1 1.5-1.5z',
] as const;

export interface PlaybackGlyphProps {
  /** `play` draws the triangle that starts playback, `pause` the two bars that stop it. */
  state: 'play' | 'pause';
  /** Width and height in dp. */
  size?: number;
  /** Defaults to the theme's `text` color. */
  color?: ColorValue;
}

/**
 * A solid play or pause glyph, drawn in SVG because the Android symbol font is
 * outlined only. Decorative: screen readers skip it, so the control around it
 * carries the label.
 */
export function PlaybackGlyph({ state, size = 24, color }: PlaybackGlyphProps) {
  const { colors } = useTheme();
  const fill = color ?? colors.text;

  return (
    <View
      testID="playback-glyph"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {state === 'play' ? (
          // The stroke in the same color rounds the triangle's corners.
          <Path
            testID="playback-glyph-play"
            d={PLAY}
            fill={fill}
            stroke={fill}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        ) : (
          PAUSE_BARS.map((bar) => (
            <Path key={bar} testID="playback-glyph-pause" d={bar} fill={fill} />
          ))
        )}
      </Svg>
    </View>
  );
}
