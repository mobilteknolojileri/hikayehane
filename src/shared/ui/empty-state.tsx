import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Icon } from './icon';
import type { IconName } from './icon-names';
import { useTabBarSpace } from './tab-bar';
import { useTheme } from './theme';

export interface EmptyStateProps {
  icon: IconName;
  title: string;
  body: string;
  /** An optional call to action under the body, such as a `PillButton`. */
  action?: ReactNode;
}

/**
 * A screen or list with nothing to show yet: the icon in a tonal circle, a
 * display-font title, a line of help, and an optional action, centered. It
 * scrolls when large text makes it taller than the screen, and pads its end
 * past the tab bar.
 */
export function EmptyState({ icon, title, body, action }: EmptyStateProps) {
  const { colors } = useTheme();
  const tabBarSpace = useTabBarSpace();

  return (
    <ScrollView
      testID="empty-state"
      className="flex-1"
      contentContainerClassName="flex-grow items-center justify-center gap-3 px-6 pt-8"
      contentContainerStyle={{ paddingBottom: 32 + tabBarSpace }}
    >
      <View className="h-20 w-20 items-center justify-center rounded-full bg-surface">
        <Icon name={icon} size={36} color={colors.text} />
      </View>
      <Text
        accessibilityRole="header"
        className="text-center font-display text-title font-bold text-text"
      >
        {title}
      </Text>
      <Text className="text-center text-base text-text-muted">{body}</Text>
      {action === undefined ? null : <View className="items-center pt-2">{action}</View>}
    </ScrollView>
  );
}
