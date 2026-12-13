import { Stack } from 'expo-router';

import { stackScreenOptions, useTheme } from './theme';

export interface TabStackProps {
  /** The header title of the tab's first screen. Without one the screen draws its own top. */
  title?: string;
}

/** A tab's native stack, with headers and screens colored from the tokens. */
export function TabStack({ title }: TabStackProps) {
  const theme = useTheme();

  return (
    <Stack screenOptions={stackScreenOptions(theme)}>
      <Stack.Screen
        name="index"
        options={title === undefined ? { headerShown: false } : { title }}
      />
    </Stack>
  );
}
