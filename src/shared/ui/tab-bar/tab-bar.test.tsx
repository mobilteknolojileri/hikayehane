import { fireEvent, screen, userEvent } from '@testing-library/react-native';
import { Platform, useWindowDimensions } from 'react-native';

import { renderWithProviders } from '@/test/render';

import { TabBar, type TabBarProps } from './tab-bar';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(),
}));

const ITEMS = [
  { key: 'home-1', label: 'Keşfet', icon: 'discover' },
  { key: 'library-1', label: 'Kitaplık', icon: 'library' },
  { key: 'tell-1', label: 'Anlat', icon: 'tell' },
  { key: 'profile-1', label: 'Profil', icon: 'profile' },
] as const;

const WRAPPER = 'tab-bar';
const LARGE_VIEW = 'tab-bar-large-item';

function setFontScale(fontScale: number) {
  jest
    .mocked(useWindowDimensions)
    .mockReturnValue({ width: 360, height: 800, scale: 2, fontScale });
}

function renderBar(props: Partial<TabBarProps> = {}) {
  return renderWithProviders(
    <TabBar
      items={ITEMS}
      selectedKey="home-1"
      onPress={jest.fn()}
      bottomInset={0}
      onHeightChange={jest.fn()}
      {...props}
    />,
  );
}

const tab = (name: string) => screen.getByRole('tab', { name });

describe('TabBar', () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'android');
    setFontScale(1);
  });

  it('shows each tab by its label and marks only the selected one', async () => {
    await renderBar({ selectedKey: 'library-1' });

    expect(screen.getAllByRole('tab')).toHaveLength(4);
    for (const { label } of ITEMS) {
      expect(tab(label).props.accessibilityState).toEqual({ selected: label === 'Kitaplık' });
    }
  });

  it('presses a tab by its key', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    await renderBar({ onPress });

    await user.press(tab('Anlat'));

    expect(onPress).toHaveBeenCalledWith('tell-1');
  });

  it('gives every tab an equal share at least 48 dp tall', async () => {
    await renderBar();

    for (const { label } of ITEMS) {
      // NativeWind doesn't turn classes into styles under Jest, so check the classes.
      expect(tab(label).props.className).toMatch(/(^|\s)min-h-12(\s|$)/);
      expect(tab(label).props.className).toMatch(/(^|\s)flex-1(\s|$)/);
    }
  });

  it('keeps each label on one line and stops it growing at 1.3 times', async () => {
    await renderBar();

    const label = screen.getByText('Kitaplık');
    expect(label.props.numberOfLines).toBe(1);
    expect(label.props.maxFontSizeMultiplier).toBe(1.3);
  });

  it('marks the selected tab with a capsule and a bold label, not by color alone', async () => {
    await renderBar();

    expect(tab('Keşfet').props.className).toMatch(/(^|\s)bg-surface-2(\s|$)/);
    expect(screen.getByText('Keşfet').props.className).toMatch(/(^|\s)font-bold(\s|$)/);
    expect(tab('Anlat').props.className).not.toMatch(/bg-surface-2/);
    expect(screen.getByText('Anlat').props.className).not.toMatch(/font-bold/);
  });

  it.each([
    [0, 16],
    [24, 32],
  ])('floats above a bottom inset of %i', async (bottomInset, paddingBottom) => {
    await renderBar({ bottomInset });

    expect(screen.getByTestId(WRAPPER)).toHaveStyle({ paddingBottom });
  });

  it('reports its height, so screens can leave room for it', async () => {
    const onHeightChange = jest.fn();
    await renderBar({ onHeightChange });

    await fireEvent(screen.getByTestId(WRAPPER), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 84 } },
    });

    expect(onHeightChange).toHaveBeenCalledWith(84);
  });

  it('shows a long-pressed tab at full size when the labels are capped', async () => {
    setFontScale(2);
    await renderBar();

    await fireEvent(tab('Kitaplık'), 'longPress');

    const large = screen.getByTestId(LARGE_VIEW, { includeHiddenElements: true });
    expect(large).toHaveTextContent('Kitaplık');
    // Screen readers already read the tab, so the large copy stays hidden from them.
    expect(screen.queryByTestId(LARGE_VIEW)).toBeNull();

    await fireEvent(tab('Kitaplık'), 'pressOut');

    expect(screen.queryByTestId(LARGE_VIEW, { includeHiddenElements: true })).toBeNull();
  });

  it('switches to a long-pressed tab, since holding it cancels the press', async () => {
    setFontScale(2);
    const onPress = jest.fn();
    await renderBar({ onPress });

    await fireEvent(tab('Kitaplık'), 'longPress');

    expect(onPress).toHaveBeenCalledWith('library-1');
  });

  it('shows no large copy when the labels already follow the font size', async () => {
    await renderBar();

    await fireEvent(tab('Kitaplık'), 'longPress');

    expect(screen.queryByTestId(LARGE_VIEW, { includeHiddenElements: true })).toBeNull();
  });

  it("uses iOS's own large content viewer and its button role", async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    setFontScale(2);
    await renderBar();

    const button = screen.getByRole('button', { name: 'Kitaplık' });
    expect(button.props.accessibilityShowsLargeContentViewer).toBe(true);
    expect(button.props.accessibilityLargeContentTitle).toBe('Kitaplık');

    await fireEvent(button, 'longPress');

    expect(screen.queryByTestId(LARGE_VIEW, { includeHiddenElements: true })).toBeNull();
  });
});
