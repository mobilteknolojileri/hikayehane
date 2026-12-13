import { Pressable, type ColorValue } from 'react-native';

import { Icon } from './icon';
import type { IconName } from './icon-names';

export interface IconButtonProps {
  icon: IconName;
  /** What the button does, read by screen readers. Required, because the button shows no text. */
  accessibilityLabel: string;
  accessibilityHint?: string;
  onPress: () => void;
  disabled?: boolean;
  /** Icon size in dp. The touch target stays at least 48 dp. */
  iconSize?: number;
  /** Defaults to the theme's `text` color. */
  color?: ColorValue;
  className?: string;
}

/** An icon-only button with a touch target of at least 48 by 48 dp. */
export function IconButton({
  icon,
  accessibilityLabel,
  accessibilityHint,
  onPress,
  disabled = false,
  iconSize,
  color,
  className,
}: IconButtonProps) {
  const base = 'min-h-12 min-w-12 items-center justify-center rounded-full active:opacity-60';
  const state = disabled ? 'opacity-40' : '';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={[base, state, className].filter(Boolean).join(' ')}
    >
      <Icon name={icon} size={iconSize} color={color} />
    </Pressable>
  );
}
