import { Pressable, Text } from 'react-native';

import { Icon } from './icon';
import type { IconName } from './icon-names';
import { useTheme } from './theme';

export interface PillButtonProps {
  label: string;
  /** Drawn before the label. */
  icon?: IconName;
  /** Without a handler the pill shows disabled, for an action that doesn't exist yet. */
  onPress?: () => void;
  /** Read by screen readers after the label, such as why the pill is disabled. */
  accessibilityHint?: string;
}

/**
 * The main action on a screen: a `primary` pill at least 48 dp tall, labeled in
 * text. Its parent sets where it sits.
 */
export function PillButton({ label, icon, onPress, accessibilityHint }: PillButtonProps) {
  const { colors } = useTheme();
  const disabled = onPress === undefined;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-12 flex-row items-center justify-center gap-2 rounded-full bg-primary px-5 py-2 active:opacity-80 ${disabled ? 'opacity-40' : ''}`}
    >
      {icon === undefined ? null : <Icon name={icon} size={20} color={colors['on-primary']} />}
      <Text className="text-base font-semibold text-on-primary">{label}</Text>
    </Pressable>
  );
}
