# AGENTS.md

Hikayehane is an open-source mobile app for stories told in real human voices. Anyone can record a story in the app, and anyone can listen for free. There is no AI narration and there are no AI-written stories.

## Ground rules

- Work like a surgeon. Read the task and the code before you change anything, change only what the task needs, and leave unrelated code alone.
- Write senior-quality code: strict types, clear names, errors handled where they occur, no dead code.
- Never commit a secret or a production limit value, such as a moderation threshold or a spam limit. Public code shouldn't reveal the limits that stop abuse.
- Never silence a check. `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, and `any` are banned, so fix the cause. A hook blocks them.
- Write the test before the logic it covers, and watch it fail first.
- Show evidence. A task is done when you can show the command you ran and its output, or a screenshot for UI work.
- Never write time estimates, schedules, or dates for the work in docs, tasks, or plans, because they go stale. Product facts, such as a sleep timer's length, are fine.
- Keep the UI simple enough that every user understands every screen.

## Language

Everything in the repo is English: code, comments, commits, docs, and agent files. The app UI ships in Turkish first, through i18n keys, and its Turkish text follows TDK spelling.

## Docs

- Public: `README.md`, `AGENTS.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, and the issue and pull request templates in `.github/`.
- Owner only, gitignored: `docs/private/` holds the product spec, the architecture, decisions (`D-NN`), and tasks (`T-NN`). `docs/analysis/` holds competitor research.
- Open gitignored docs by path, since a search from the repo root can skip them.
- `LICENSE`, `LICENSE-PERMISSIONS`, and `NOTICE` change only when the owner asks, because a published permission can't be withdrawn.
- If you don't have `docs/private/`, follow this file and the code.

## Commits

Conventional Commits, enforced by commitlint (`commitlint.config.js`). The header is at most 60 characters with a scope from the fixed list, and an optional short body explains why. One commit per finished task. Full rules: `.claude/skills/commit/SKILL.md`.

## Commands

- `pnpm install` installs dependencies and the lefthook git hooks. `package.json` pins pnpm, and `.node-version` pins Node.
- `pnpm start` starts Metro. Stop it before `pnpm install` or `pnpm add`, because on Windows it locks `node_modules`.
- `pnpm check` runs every gate in order: `format:check`, `lint`, `typecheck`, `test:coverage`, `test:repo`, `check:locales`, and `check:licenses`. The pre-push hook and CI run it too.
- `pnpm test` runs Jest. `pnpm test:coverage` also enforces the coverage threshold.
- `pnpm check:licenses` fails when a production dependency's license isn't compatible with AGPL-3.0-or-later.
- `pnpm check:dco [range]` fails when a commit in the range has no DCO sign-off from its author or committer. CI runs it on every pull request except Renovate's. It isn't part of `pnpm check`.
- `pnpm test:repo` runs the `node:test` suites for the Claude hooks, the lint rules, and the repo scripts.
- `pnpm format` formats the repo with Prettier.
- The pre-commit hook runs Prettier, ESLint, and gitleaks on staged files, so `gitleaks` must be on your PATH.
