# Hikayehane

[![CI](https://github.com/mobilteknolojileri/hikayehane/actions/workflows/ci.yml/badge.svg)](https://github.com/mobilteknolojileri/hikayehane/actions/workflows/ci.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/mobilteknolojileri/hikayehane/badge)](https://scorecard.dev/viewer/?uri=github.com/mobilteknolojileri/hikayehane)

Hikayehane is an open-source mobile app for stories told in real human voices. Anyone can record a story in the app, and anyone can listen for free. There is no AI narration and there are no AI-written stories.

## Principles

- Listening is free.
- There are no ads.
- You don't need an account to listen.
- A person reviews every episode.

## Status

Hikayehane is in early development, with Android first and a Turkish interface. There's no release yet.

Outside pull requests and issues are welcome, and [CONTRIBUTING.md](CONTRIBUTING.md) explains how.

## Run it

You need the Node version in `.node-version`, the pnpm version in `package.json`, and [gitleaks](https://github.com/gitleaks/gitleaks) on your PATH. [CONTRIBUTING.md](CONTRIBUTING.md#set-up-your-machine) walks through the setup.

```bash
pnpm install
pnpm android
pnpm check
```

`pnpm android` starts Metro and opens the app in Expo Go on an Android emulator or a connected phone. `pnpm check` runs the format, lint, type, test, locale, and license checks that CI requires. [AGENTS.md](AGENTS.md) lists every command and the rules for working in this repo.

## Links

- [Contributing](CONTRIBUTING.md)
- [Code of conduct](CODE_OF_CONDUCT.md)
- [Security policy](SECURITY.md)

## License

Copyright mobilteknolojileri and contributors. The code and docs are licensed under [AGPL-3.0-or-later](LICENSE), with [additional permissions](LICENSE-PERMISSIONS) that let anyone ship a build through an app store on the conditions in that file, and link Google's Play and sign-in libraries, but not Google's advertising libraries.

- The Figtree font is under the SIL Open Font License 1.1, in [its `OFL.txt`](assets/fonts/Figtree/OFL.txt).
- The code of conduct is adapted from the Contributor Covenant 3.0 and stays under CC BY-SA 4.0.
- The name Hikayehane and the app icon are reserved. A fork must use its own name and icon, as [NOTICE](NOTICE) says.
- Stories belong to the narrators who tell them, and they aren't in this repo.
