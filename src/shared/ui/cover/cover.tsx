import { memo, useId, useMemo } from 'react';
import { View } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import {
  arcPath,
  barPath,
  coverSpec,
  wavePath,
  type CoverCategory,
  type CoverFigure,
  type CoverPalette,
} from '@/shared/lib/cover';

import { DISPLAY_FONT } from '../theme';

/** Narrower covers show art only, so the title is never drawn under 12 dp. */
const COVER_TITLE_MIN_WIDTH = 120;

export interface CoverProps {
  /** The story id. It seeds the art, so a story always gets the same cover. */
  id: string;
  title: string;
  category: CoverCategory;
  /** Width and height in dp. Covers are square. */
  width: number;
  /** Corner radius in dp. */
  radius?: number;
  /** The title's font. Defaults to the display font. */
  fontFamily?: string;
}

/** `useId` output with only the characters an SVG `url(#id)` reference accepts. */
function useSvgId(prefix: string): string {
  return `${prefix}${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

function Figure({
  figure,
  palette,
  height,
}: {
  figure: CoverFigure;
  palette: CoverPalette;
  height: number;
}) {
  const color = palette[figure.color];
  switch (figure.kind) {
    case 'circle':
      return (
        <Circle
          cx={figure.cx}
          cy={figure.cy}
          r={figure.r}
          fill={color}
          fillOpacity={figure.opacity}
        />
      );
    case 'ring':
      return (
        <Circle
          cx={figure.cx}
          cy={figure.cy}
          r={figure.r}
          fill="none"
          stroke={color}
          strokeWidth={figure.width}
          strokeOpacity={figure.opacity}
        />
      );
    case 'arc':
      return (
        <Path
          d={arcPath(figure)}
          fill="none"
          stroke={color}
          strokeWidth={figure.width}
          strokeLinecap="round"
          strokeOpacity={figure.opacity}
        />
      );
    case 'bar':
      return <Path d={barPath(figure)} fill={color} fillOpacity={figure.opacity} />;
    case 'wave':
      return <Path d={wavePath(figure, 100, height)} fill={color} fillOpacity={figure.opacity} />;
  }
}

/**
 * A story's generated cover: a gradient, a few shapes, and from 120 dp wide
 * the title. It's decorative and hidden from screen readers; the control
 * around it, or the title next to it, carries the name.
 */
export const Cover = memo(function Cover({
  id,
  title,
  category,
  width,
  radius = 0,
  fontFamily = DISPLAY_FONT,
}: CoverProps) {
  const withTitle = width >= COVER_TITLE_MIN_WIDTH;
  const spec = useMemo(
    () => coverSpec({ id, title, category, withTitle }),
    [id, title, category, withTitle],
  );
  const gradientId = useSvgId('cover-gradient');
  const clipId = useSvgId('cover-clip');
  const { palette, gradient, title: drawnTitle } = spec;
  const corner = (radius * spec.width) / width;

  return (
    <View
      testID="cover"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width, height: width }}
    >
      <Svg
        width={width}
        height={width}
        viewBox={`0 0 ${String(spec.width)} ${String(spec.height)}`}
      >
        <Defs>
          <LinearGradient
            id={gradientId}
            x1={gradient.x1}
            y1={gradient.y1}
            x2={gradient.x2}
            y2={gradient.y2}
          >
            <Stop offset={0} stopColor={palette.from} />
            <Stop offset={1} stopColor={palette.to} />
          </LinearGradient>
          <ClipPath id={clipId}>
            <Rect width={spec.width} height={spec.height} rx={corner} ry={corner} />
          </ClipPath>
        </Defs>
        <G clipPath={`url(#${clipId})`}>
          <Rect width={spec.width} height={spec.height} fill={`url(#${gradientId})`} />
          {spec.figures.map((figure, index) => (
            <Figure key={index} figure={figure} palette={palette} height={spec.height} />
          ))}
          {drawnTitle === null ? null : (
            // One text per line, placed by a transform: react-native-svg's
            // typings mark the `x` and `y` props as deprecated.
            <G testID="cover-title">
              {drawnTitle.lines.map((line, index) => (
                <SvgText
                  key={index}
                  transform={`translate(${String(drawnTitle.x)} ${String(line.y)})`}
                  fill={palette.ink}
                  fontFamily={fontFamily}
                  fontSize={drawnTitle.fontSize}
                  fontWeight="800"
                >
                  {line.text}
                </SvgText>
              ))}
            </G>
          )}
        </G>
      </Svg>
    </View>
  );
});
