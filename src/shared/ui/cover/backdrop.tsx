import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

export interface BackdropProps {
  /** The top color, usually `coverTint(story, scheme)`. */
  from: string;
  /** The bottom color, usually the theme's `bg`. */
  to: string;
}

/**
 * A vertical gradient that fills its parent behind the content. Decorative:
 * it takes no touches and is hidden from screen readers.
 */
export function Backdrop({ from, to }: BackdropProps) {
  const gradientId = `backdrop${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <View
      testID="backdrop"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.passThrough]}
    >
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={gradientId} x1={0} y1={0} x2={0} y2={1}>
            <Stop offset={0} stopColor={from} />
            <Stop offset={1} stopColor={to} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ passThrough: { pointerEvents: 'none' } });
