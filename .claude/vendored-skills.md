# Vendored skills

These skills are copied from upstream at a pinned commit. They're written for any Expo app, so `AGENTS.md` and the repo decisions win when they disagree.

## Committed

| Skill                                                                                                                                | Source repo                              | Upstream path                        | Commit                                     |
| ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- | ------------------------------------ | ------------------------------------------ |
| `eas-app-stores`, `expo-animation`, `expo-data-fetching`, `expo-dev-client`, `expo-module`, `expo-router`, `expo-ui`, `expo-upgrade` | `expo/skills`                            | `plugins/expo/skills/<name>`         | `6ec5639dbb9c75b2e5ee89ff7f0b2c1c0bae9f1f` |
| `react-native-best-practices`                                                                                                        | `callstackincubator/agent-skills`        | `skills/react-native-best-practices` | `59e9d17446a248b21d86f078fcd0bd2d36db1ca4` |
| `react-native-testing`                                                                                                               | `callstack/react-native-testing-library` | `skills/react-native-testing`        | `e2d987e3a7bdd16ce906efb9173b415ab06fcaa1` |

Local changes:

- Each folder carries its source repo's MIT `LICENSE`. `expo-animation` already ships its author's license, so Expo's sits next to it as `LICENSE.expo`.
- `expo-ui` has no `allowed-tools` line. Upstream pre-approves `npx --yes @expo/agent-cli@latest`, an unpinned package that skips the pnpm release-age and trust checks (D-20).

## Local only

These are gitignored because their repos have no LICENSE file. To install one, copy its folder from the listed commit.

| Skill                             | Source repo                    | Upstream path                        | Commit                                     |
| --------------------------------- | ------------------------------ | ------------------------------------ | ------------------------------------------ |
| `swm-react-native-best-practices` | `software-mansion-labs/skills` | `skills/react-native-best-practices` | `c8b363de4d580361a6f477184d43d742ae8b2f46` |
| `vercel-react-native-skills`      | `vercel-labs/agent-skills`     | `skills/react-native-skills`         | `18e8440f8e9eebe072fe1617bf19af957e942a97` |

`swm-react-native-best-practices` is renamed in its folder and `name` field, because the Callstack skill already uses `react-native-best-practices`.

## Known conflicts

- Run pnpm where a skill shows npm, yarn, or bun commands.
- The first release is Android only, so treat iOS-only advice (TestFlight, SwiftUI-only modifiers, `NativeTabs` iOS features) as out of scope.
- The Software Mansion `audio` reference covers `react-native-audio-api`. The app uses `expo-audio`.

## Updating

Renovate doesn't track these skills, so update them by hand.

1. Clone the source repo into an empty temp folder and check out the new commit.
2. Diff each upstream folder against the copy here. Read any new `allowed-tools`, `!` command lines, and scripts before taking them.
3. Copy the folder, reapply the local changes above, and update the commit in this file.
