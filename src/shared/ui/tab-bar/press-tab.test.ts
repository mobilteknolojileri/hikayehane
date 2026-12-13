import { pressTab } from './press-tab';

function setup(defaultPrevented = false) {
  const emit = jest.fn(() => ({ defaultPrevented }));
  const navigateToTab = jest.fn();
  return { emitter: { emit }, emit, navigateToTab };
}

describe('pressTab', () => {
  it('announces the press and goes to a tab that is not selected', () => {
    const { emitter, emit, navigateToTab } = setup();

    pressTab({ emitter, navigateToTab, routeKey: 'library-1', selected: false });

    expect(emit).toHaveBeenCalledWith({
      type: 'tabPress',
      target: 'library-1',
      canPreventDefault: true,
    });
    expect(navigateToTab).toHaveBeenCalledWith('library-1');
  });

  it('only announces the press on the selected tab, so its stack can pop to the top', () => {
    const { emitter, emit, navigateToTab } = setup();

    pressTab({ emitter, navigateToTab, routeKey: 'library-1', selected: true });

    expect(emit).toHaveBeenCalledTimes(1);
    expect(navigateToTab).not.toHaveBeenCalled();
  });

  it('stays put when a listener prevents the press', () => {
    const { emitter, navigateToTab } = setup(true);

    pressTab({ emitter, navigateToTab, routeKey: 'library-1', selected: false });

    expect(navigateToTab).not.toHaveBeenCalled();
  });
});
