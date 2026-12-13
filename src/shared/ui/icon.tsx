import { SymbolView } from 'expo-symbols';
import {
  type ColorValue,
  Platform,
  type StyleProp,
  useWindowDimensions,
  type ViewStyle,
} from 'react-native';

import { ICONS, type IconName } from './icon-names';
import { useTheme } from './theme';

export interface IconProps {
  name: IconName;
  /** Width and height in dp. */
  size?: number;
  /** Defaults to the theme's `text` color. */
  color?: ColorValue;
  style?: StyleProp<ViewStyle>;
}

/**
 * A decorative SF Symbol on iOS and Material Symbol on Android. Screen readers
 * skip it, so the control around it carries the label.
 *
 * On Android the glyph is text that grows with the system font size, so it
 * would spill out of its box at large sizes. There the glyph is drawn at the
 * size divided by the font scale. Android scales large text by less than the
 * font scale, so at large sizes the glyph comes out a little smaller than the
 * box, and the box centers it.
 */
export function Icon({ name, size = 24, color, style }: IconProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();

  return (
    <SymbolView
      name={ICONS[name]}
      size={Platform.OS === 'android' ? size / fontScale : size}
      tintColor={color ?? colors.text}
      style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}
      aria-hidden
    />
  );
}
