# Contributing to Hikayehane

## Status

Outside pull requests are welcome. Issues are welcome too, in English or Turkish, for a bug or an idea.

Two kinds of report never go in an issue. Report a security vulnerability privately, as [SECURITY.md](SECURITY.md) explains. Report a story or other content with the report option in the app.

## What fits

- Bug fixes, accessibility fixes, tests, and docs.
- A feature starts as an issue. The maintainer decides whether it fits the app before anyone writes code for it.
- No new UI languages for now. The app ships in Turkish first.

## Set up your machine

1. Install the Node version in `.node-version`.
2. Install the pnpm version that `packageManager` names in `package.json`.
3. Install [gitleaks](https://github.com/gitleaks/gitleaks) and put it on your PATH, because the pre-commit hook runs it:
   - Windows: `winget install Gitleaks.Gitleaks`
   - macOS: `brew install gitleaks`
   - Linux: download a binary from the [releases page](https://github.com/gitleaks/gitleaks/releases).
4. Run `pnpm install`. It also installs the git hooks.

pnpm refuses a package version that was published less than a day ago (`minimumReleaseAge` in `pnpm-workspace.yaml`). If an install fails for that reason, wait for the release to age, and don't add an exclude to get past it.

[AGENTS.md](AGENTS.md) lists every command. On Windows, read its note about stopping Metro before `pnpm install`.

## Never commit these

- Secrets: keys, tokens, passwords, or an `.env` file with real values. gitleaks checks each commit, but it can miss one.
- A production limit value, such as a moderation threshold or a spam limit. Public code shouldn't reveal the limits that stop abuse.
- Anything from `docs/private/` or `docs/analysis/`. Those folders hold the maintainer's notes and stay out of git.

## Pull request titles

Every pull request is squash-merged, so its title becomes the only commit on `main`, and GitHub adds ` (#N)` to the end. CI lints the title with that suffix, using commitlint:

- Follow [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): summary`, for example `fix(player): resume at the saved position`.
- Take the scope from the list in [`commitlint.config.js`](commitlint.config.js).
- The header may be 60 characters with the suffix, so keep your title near 50.

## Sign off your commits

Every commit in your pull request needs a `Signed-off-by: Name <email>` line that matches the commit's author or committer. With it, you certify the Developer Certificate of Origin below and license your contribution as [License of contributions](#license-of-contributions) says. The `commits` job in CI fails when a commit has no matching sign-off.

- Sign off as you commit: `git commit -s`.
- Check your branch before you push: `pnpm check:dco main..HEAD`.
- Fix commits you already made: `git rebase --signoff main`, then `git push --force-with-lease`. Here `main` is your up-to-date copy of this repo's `main` branch.
- A merge commit needs a sign-off too. Rebase onto `main` instead of merging it, or merge with `git merge --signoff`.
- A sign-off is a line of text. It isn't GPG or SSH commit signing, and you don't need a key.
- A GitHub noreply email works, as long as the commit uses the same one.

```text
Developer Certificate of Origin
Version 1.1

Copyright (C) 2004, 2006 The Linux Foundation and its contributors.

Everyone is permitted to copy and distribute verbatim copies of this
license document, but changing it is not allowed.


Developer's Certificate of Origin 1.1

By making a contribution to this project, I certify that:

(a) The contribution was created in whole or in part by me and I
    have the right to submit it under the open source license
    indicated in the file; or

(b) The contribution is based upon previous work that, to the best
    of my knowledge, is covered under an appropriate open source
    license and I have the right under that license to submit that
    work with modifications, whether created in whole or in part
    by me, under the same open source license (unless I am
    permitted to submit under a different license), as indicated
    in the file; or

(c) The contribution was provided directly to me by some other
    person who certified (a), (b) or (c) and I have not modified
    it.

(d) I understand and agree that this project and the contribution
    are public and that a record of the contribution (including all
    personal information I submit with it, including my sign-off) is
    maintained indefinitely and may be redistributed consistent with
    this project or the open source license(s) involved.
```

## How a pull request goes in

1. Fork the repo and create a branch.
2. Make the change, writing each test before the code it covers.
3. Run `pnpm check` until it passes. The pre-push hook runs it too.
4. Open the pull request and fill in its template.
5. Wait for CI. GitHub holds workflow runs for pull requests from outside contributors until the maintainer approves them.
6. Get the `ci` check green. It's the only required check, and it passes when every other job passes.
7. The maintainer reviews your pull request and squash-merges it. There's no promised review time.

## License of contributions

Hikayehane is licensed under [AGPL-3.0-or-later](LICENSE), with the additional permissions in [LICENSE-PERMISSIONS](LICENSE-PERMISSIONS) and the name and icon terms in [NOTICE](NOTICE). The permissions let anyone ship a build through an app store on the conditions in `LICENSE-PERMISSIONS`, and link Google's Play and sign-in libraries, but not Google's advertising libraries.

When you sign off a commit, you state this in writing for your contribution in that commit:

- You license it to the maintainer and to everyone who receives Hikayehane, under AGPL-3.0-or-later.
- You grant the additional permissions in `LICENSE-PERMISSIONS`, as that file reads in the last commit of your pull request.
- You accept the name and icon terms in `NOTICE` as additional terms for your contribution, as that file reads in the last commit of your pull request.
- The license is non-exclusive, worldwide, free of charge, and lasts for the full term of copyright. It covers the rights to adapt, reproduce, distribute, perform, and communicate the contribution to the public. These are the rights in articles 21 to 25 of Turkish Law No. 5846.
- You keep your copyright. There's no contributor license agreement and no copyright transfer.

If you wrote the code as part of your job, your employer may hold the rights. Get your employer's permission before you sign off.

Türkçesi: Bir commit'i `Signed-off-by` satırıyla imzaladığında, o commit'teki katkını AGPL-3.0-or-later lisansıyla ve `LICENSE-PERMISSIONS` dosyasının pull request'indeki son commit'teki hâliyle verdiği ek izinlerle bakımcıya ve Hikayehane'yi alan herkese lisanslarsın. `NOTICE` dosyasındaki ad ve simge koşullarını da pull request'indeki son commit'teki hâliyle katkın için ek koşul olarak kabul edersin. Lisans basit (münhasır olmayan) ve ücretsizdir, yer bakımından sınırsızdır, koruma süresi boyunca geçerlidir. 5846 sayılı Kanun'un 21 ila 25. maddelerindeki işleme, çoğaltma, yayma, temsil ve umuma iletim haklarını kapsar. Telif hakkın sende kalır.

## AI tools and agent files

[AGENTS.md](AGENTS.md) holds the rules for everyone who works in the repo, people and coding agents alike. [CLAUDE.md](CLAUDE.md) and the `.claude/` folder set up Claude Code for the same rules. You may use AI tools to write code, and the person who signs off on a commit answers for all of it.

## Language

Code, comments, commits, and docs are in English. The app UI is Turkish first, through i18n keys, and its Turkish text follows TDK spelling. Issues may be in English or Turkish.

## Links

- [Code of conduct](CODE_OF_CONDUCT.md)
- [Security policy](SECURITY.md)
- [License](LICENSE)
- [Additional permissions](LICENSE-PERMISSIONS)
- [Name and icon terms](NOTICE)
- [Developer Certificate of Origin](https://developercertificate.org/)
