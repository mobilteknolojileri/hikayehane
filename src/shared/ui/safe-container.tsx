import { cssInterop } from 'nativewind';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Edge } from 'react-native-safe-area-context';

// Lets NativeWind turn `className` into `style` on SafeAreaView. NativeWind
// registers SafeAreaView itself on a device, but not under Jest, so this keeps
// tests and the app on the same mapping. The mapping is the same, so it's safe
// to run twice.
cssInterop(SafeAreaView, { className: 'style' });

export type WarnFunction = (message: string) => void;

export interface SafeContainerProps {
  children: ReactNode;
  /** Sides that get safe-area padding. */
  edges?: readonly Edge[];
  className?: string;
  style?: StyleProp<ViewStyle>;
}

const NESTED_WARNING =
  '[SafeContainer] Nested safe-area wrapper: the insets are applied twice. Remove the inner SafeContainer.';

const DEFAULT_EDGES: readonly Edge[] = ['top', 'bottom'];

// True inside a SafeContainer, so a nested one can tell its insets would double.
const InsideSafeContainer = createContext(false);

/**
 * Builds the screen-level safe-area wrapper. In development it warns when a
 * SafeContainer sits inside another one, because nesting doubles the padding.
 */
export function createSafeContainer(
  isDev: boolean,
  warn: WarnFunction,
): (props: SafeContainerProps) => ReactNode {
  return function SafeContainer({
    children,
    edges = DEFAULT_EDGES,
    className,
    style,
  }: SafeContainerProps) {
    const isNested = useContext(InsideSafeContainer);

    useEffect(() => {
      if (isDev && isNested) {
        warn(NESTED_WARNING);
      }
    }, [isNested]);

    return (
      <InsideSafeContainer.Provider value>
        <SafeAreaView
          edges={edges}
          className={className === undefined ? 'flex-1' : `flex-1 ${className}`}
          style={style}
        >
          {children}
        </SafeAreaView>
      </InsideSafeContainer.Provider>
    );
  };
}

// Reads `console.warn` at call time, so later patches (LogBox, test spies) apply.
export const SafeContainer = createSafeContainer(__DEV__, (message) => {
  console.warn(message);
});
