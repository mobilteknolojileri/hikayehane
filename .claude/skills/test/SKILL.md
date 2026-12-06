---
name: test
description: How to write tests first in Hikayehane. Use before writing or changing any logic, hook, component, data-layer function, RLS policy, or Edge Function, and when a test fails or a mock is needed.
---

# Test

Write the test, run it, and watch it fail for the right reason. Then write the code. Show the red and the green output as evidence.

## What gets a failing test first

| Layer                                              | Rule                                                  |
| -------------------------------------------------- | ----------------------------------------------------- |
| Pure logic, hooks, feature `api` functions         | Always, before the code                               |
| RLS policies, Edge Function handlers               | Always, before the migration or handler               |
| Components with behavior (states, presses, errors) | Before the code, one test per behavior                |
| Layout-only components, route files                | No test                                               |
| Whole-app flows                                    | A Maestro smoke flow, written after the feature works |

## Tools and files

- Jest 30 with `jest-expo`, and React Native Testing Library 14.
- A test sits next to its source as `name.test.ts` or `name.test.tsx`. Never put a test in `src/app`, because Expo Router treats every file there as a route.
- Shared mocks and render helpers live in `src/test`.
- Run tests with the commands in `AGENTS.md`. Don't invent script names.

## Component tests

RNTL 14 is async. Await `render`, `renderHook`, `rerender`, `unmount`, `fireEvent`, and `act`.

```tsx
it('shows pause after recording starts', async () => {
  const user = userEvent.setup();
  await renderWithProviders(<RecordButton />);
  await user.press(screen.getByRole('button', { name: t('studio.record') }));
  expect(await screen.findByRole('button', { name: t('studio.pause') })).toBeOnTheScreen();
});
```

- Query in this order: `getByRole` with `name`, `getByLabelText`, `getByPlaceholderText`, `getByText`, and `getByTestId` last. If no role fits, fix the component's accessibility first.
- Use `userEvent`. Use `fireEvent` only for events `userEvent` lacks.
- Take expected text from `t('key')`, not from a Turkish literal.
- `renderWithProviders` in `src/test` wraps the tree in the app's providers. Once TanStack Query arrives, it also gives each test a fresh `QueryClient` with `retry: false`.
- NativeWind classes don't turn into styles under Jest, because no CSS is compiled there. Assert behavior and text, not styles. The emulator checks the look.
- No snapshots. No `UNSAFE_*` queries, `update`, or `react-test-renderer`, which v14 removed.
- No focused or skipped tests. Type mocks with `jest.mocked()` instead of loosening their types.

## Mocks

- `expo-audio`: one hand-written mock in `src/test`, loaded by the Jest setup file, with helpers that push player and recorder status. Don't mock it again inside a test file. The mock can drift from the real module, so real sound is checked on a phone.
- Server data above the data layer: mock the feature's `api` module and return a typed `Result`. Never mock supabase-js or `fetch` in a hook or component test.
- The data layer itself: test `api` functions against the fake Supabase client in `src/test`. Cover the success row, the error mapped to an `AppError` code, and a row that fails validation.
- Time and network state: Jest fake timers, and TanStack Query's `onlineManager`.

## Maestro

- Flows live in `.maestro/`. Keep 3 to 5: launch, sign in, play, record and upload, and the offline error.
- Select by visible text, or by `testID` when the text isn't stable.
- Run them on the emulator before a release. They aren't written first and don't run on every commit.

## Backend

- RLS: a pgTAP file in `supabase/tests/` that fails before the policy migration exists. Test as an anonymous user, as the owner, and as another signed-in user. Run it with `supabase test db`.
- Edge Functions: export the handler as a pure function that takes its dependencies, and test it with `deno test` and a fake client.

## Coverage

Coverage must reach 80% of lines and branches in `src/shared/lib` and in feature `hooks` and `api`. There's no global threshold. Don't add a test only to raise a number.
