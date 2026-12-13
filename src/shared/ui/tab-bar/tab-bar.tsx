import { useState } from 'react';
import { Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';

import { Icon } from '../icon';
import type { IconName } from '../icon-names';
import { useTheme } from '../theme';

// Four labels don't fit a narrow phone at larger sizes, so they stop growing
// here and a long press shows the full size (D-59).
const MAX_LABEL_SCALE = 1.3;
/** The least room under the bar, for phones with no bottom inset. */
const MIN_BOTTOM_INSET = 8;
const BOTTOM_GAP = 8;

export interface TabBarItem {
  key: string;
  label: string;
  icon: IconName;
}

export interface TabBarProps {
  items: readonly TabBarItem[];
  selectedKey: string | undefined;
  onPress: (key: string) => void;
  /** The system's bottom inset, such as the navigation bar. */
  bottomInset: number;
  /** The height the bar covers, so screens can pad their content past it. */
  onHeightChange: (height: number) => void;
}

/**
 * The floating tab bar: a `surface` pill over the bottom of the screens, with
 * the selected tab on a `surface-2` capsule in a bold label. It's opaque, so
 * labels keep their checked contrast over any content behind it.
 */
export function TabBar({ items, selectedKey, onPress, bottomInset, onHeightChange }: TabBarProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const [pressed, setPressed] = useState<TabBarItem | null>(null);
  const ios = Platform.OS === 'ios';
  // iOS shows its own large content viewer.
  const showsLargeItem = !ios && fontScale > MAX_LABEL_SCALE;

  return (
    <View
      testID="tab-bar"
      className="absolute inset-x-0 bottom-0 items-center px-4"
      pointerEvents="box-none"
      style={{ paddingBottom: Math.max(bottomInset, MIN_BOTTOM_INSET) + BOTTOM_GAP }}
      onLayout={(event) => {
        onHeightChange(event.nativeEvent.layout.height);
      }}
    >
      {/* The large item sits above this box, so it clears the pill, not the padding. */}
      <View className="w-full max-w-[480px] items-center" pointerEvents="box-none">
        {pressed === null ? null : <LargeItem item={pressed} />}
        <View
          accessibilityRole="tablist"
          className="w-full flex-row rounded-full bg-surface p-1.5"
          style={{ boxShadow: '0 4px 16px rgba(0, 0, 0, 0.16)' }}
        >
          {items.map((item) => {
            const selected = item.key === selectedKey;
            const color = selected ? colors.text : colors['text-muted'];

            return (
              <Pressable
                key={item.key}
                // React Native's `tab` role misbehaves on iOS, and Expo Router uses `button` there.
                accessibilityRole={ios ? 'button' : 'tab'}
                accessibilityState={{ selected }}
                accessibilityLabel={item.label}
                accessibilityShowsLargeContentViewer={ios}
                accessibilityLargeContentTitle={item.label}
                onPress={() => {
                  onPress(item.key);
                }}
                // A long press cancels `onPress`, so it switches tabs itself.
                onLongPress={
                  showsLargeItem
                    ? () => {
                        setPressed(item);
                        onPress(item.key);
                      }
                    : undefined
                }
                onPressOut={() => {
                  setPressed(null);
                }}
                className={`min-h-12 flex-1 items-center justify-center gap-0.5 rounded-full py-1.5 active:opacity-80 ${selected ? 'bg-surface-2' : ''}`}
              >
                <Icon name={item.icon} size={24} color={color} />
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={MAX_LABEL_SCALE}
                  className={`text-[12px] ${selected ? 'font-bold text-text' : 'font-medium text-text-muted'}`}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/** The pressed tab's icon and label at the full font size, above the bar. */
function LargeItem({ item }: { item: TabBarItem }) {
  const { colors } = useTheme();

  return (
    <View
      testID="tab-bar-large-item"
      className="absolute bottom-full mb-2 items-center gap-2 rounded-card bg-surface-2 px-8 py-5"
      pointerEvents="none"
      aria-hidden
      importantForAccessibility="no-hide-descendants"
    >
      <Icon name={item.icon} size={56} color={colors.text} />
      <Text className="text-center text-[22px] font-bold text-text">{item.label}</Text>
    </View>
  );
}
