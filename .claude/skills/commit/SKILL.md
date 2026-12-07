---
name: commit
description: Commits finished Hikayehane work with a Conventional Commits message. Use when a task closes or the owner says "commit".
---

# Commit

Commits are large and few: one per finished task. Someone reading the history later should understand what changed and why from the message alone. Never commit a broken state.

## Before

1. Read `git status` and `git diff`. If a change isn't yours, leave it unstaged and tell the owner.
2. Run `pnpm check` (see `AGENTS.md`). The lefthook hooks run the gates again on commit and push.
3. Stage paths explicitly. Don't stage files you haven't read.

## Message

- Header: `type(scope): description`, at most 60 characters. commitlint rejects longer headers.
- Types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `build`, `ci`, `chore`, `revert`.
- Scope: one from `scope-enum` in `commitlint.config.js`.
- Description: imperative, lowercase, no period, no code identifiers.
- Body: optional, with lines of at most 100 characters. A large commit gets a few bullets on what changed and one line on why.
- Breaking change: `!` after the scope and a `BREAKING CHANGE:` footer.

```bash
git add src/features/player/sleep-timer.ts src/features/player/sleep-timer.test.ts
git commit -F - <<'EOF'
feat(player): add sleep timer

- Stop playback after 10, 30, or 60 minutes, or at the end of the episode
- Fade the volume over the last 10 seconds

Listeners fall asleep to stories; competitors' reviews ask for this.
EOF
```

## Never

The `guard-git` hook blocks each of these:

- Push. The owner pushes, so give them a PowerShell block.
- Change the identity: no `--author`, no `-c user.*`, no `git config user.*`, no `GIT_AUTHOR_*` variables.
- Turn off signing: no `--no-gpg-sign`, no `commit.gpgsign=false`. Commits keep the owner's SSH signature.
- Add a `Co-Authored-By` trailer.
- Skip hooks with `--no-verify`, `-n`, or `core.hooksPath`.
- Throw work away: `reset --hard`, `clean -f`, a path `checkout`, `checkout -f`, `restore` of the working tree, `branch -D`, `stash drop`.
- Change GitHub with `gh`: `gh api` writes, merges, secrets, releases, and other non-read subcommands. The owner runs those from a PowerShell block (see the `ci` skill).

The hook can't see the remote, so this one is on you: never amend or rewrite a commit the owner has already pushed.
