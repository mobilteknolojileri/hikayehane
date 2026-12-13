import { Text, View } from 'react-native';

import { Icon } from './icon';
import { PillButton } from './pill-button';
import { useTheme } from './theme';

export interface SignInCardProps {
  title: string;
  body: string;
  actionLabel: string;
  /** Without a handler the button shows disabled, while sign-in doesn't exist yet. */
  onSignIn?: () => void;
  /** A short line under the button, such as why it's disabled. A disabled button also reads it as its hint. */
  note?: string;
}

/** The offer to sign in: why it's worth it, and one pill to do it. */
export function SignInCard({ title, body, actionLabel, onSignIn, note }: SignInCardProps) {
  const { colors } = useTheme();

  return (
    <View className="gap-3 rounded-card bg-surface p-5">
      <View className="h-12 w-12 items-center justify-center rounded-full bg-surface-2">
        <Icon name="signIn" size={26} color={colors.text} />
      </View>
      <Text accessibilityRole="header" className="font-display text-title font-bold text-text">
        {title}
      </Text>
      <Text className="text-base text-text-muted">{body}</Text>
      <View className="items-start">
        <PillButton
          label={actionLabel}
          icon="signIn"
          onPress={onSignIn}
          accessibilityHint={onSignIn === undefined ? note : undefined}
        />
      </View>
      {note === undefined ? null : <Text className="text-sm text-text-muted">{note}</Text>}
    </View>
  );
}
