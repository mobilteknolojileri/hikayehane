---
name: ci
description: How CI and Renovate work in Hikayehane and how to change them. Use before editing `.github` or `renovate.json`, when a CI job is red, when a Renovate PR needs handling, or when a GitHub setting must change.
---

# CI

CI is the gate that counts, because git hooks can be skipped and never run on outside pull requests. Claude can't push or change GitHub settings, so every proof on GitHub waits for the owner's push.

## Map

| File                              | What it does                                                                                             |
| --------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `.github/workflows/ci.yml`        | Runs every gate on pushes to `main` and on pull requests. The final `ci` job is the only required check. |
| `.github/workflows/scorecard.yml` | OpenSSF Scorecard: weekly, on pushes to `main`, and when branch protection changes.                      |
| `renovate.json`                   | Dependency updates through the Mend Renovate app.                                                        |

CodeQL runs from GitHub's default setup and has no file. Dependabot alerts are on, and Dependabot's own pull requests are off.

## A red job

| Job                 | Run locally                                                                                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `check`             | `pnpm check`                                                                                                                                           |
| `expo`              | `pnpm exec expo install --check`, then `pnpm exec expo export --platform android --output-dir <temp dir>`                                              |
| `commits`           | `pnpm exec commitlint --from <base> --to HEAD`, or pipe `<PR title> (#<number>)` into `pnpm exec commitlint`. Sign-offs: `pnpm check:dco <base>..HEAD` |
| `secrets`           | `gitleaks git --redact --no-banner`                                                                                                                    |
| `workflows`         | `actionlint`, then `zizmor .github`                                                                                                                    |
| `dependency-review` | Read the job summary on GitHub                                                                                                                         |

Read runs with `gh run list` and `gh run view <id> --log-failed`. When a job fails only on GitHub, rerun its command locally with `CI=true` first, because some tools change behavior under it (typescript-eslint turns on single-run type checking). Run actionlint at the version pinned in `ci.yml`, and zizmor at the version that the pinned `zizmor-action` installs. If they aren't on the PATH, download the release, check its SHA-256, and keep it outside the repo.

A pull request's title becomes the squash commit on `main` with ` (#<number>)` added, so CI lints the title with that suffix.

## Changing a workflow

- Pin every action by its full commit SHA with the tag in a comment: `uses: owner/repo@<sha> # v1.2.3`. Resolve the SHA with `gh api repos/<owner>/<repo>/commits/<tag> --jq .sha`, never from memory. `scripts/check-workflows.test.mjs` fails on anything else, local actions included, because actionlint and zizmor disagree on how to call them.
- Top-level `permissions` start at read, and a job asks for more by name.
- Every checkout sets `persist-credentials: false`.
- Never use `pull_request_target` or `workflow_run`.
- Never put `${{ }}` inside `run:`. Pass the value through `env:`.
- Every new job joins the `needs` list of `ci`, and no job that `ci` needs gets a `paths` filter, which would leave the required check pending.
- A step calls a pnpm script when one exists, so CI and the pre-push hook run the same command.
- Downloaded tools carry a `# renovate:` comment above their `*_VERSION`. When Renovate bumps one, copy the new SHA-256 into `*_SHA256` from the release's checksums file.
- Proof: `pnpm test:repo`, actionlint, and zizmor all clean, then the run after the owner pushes. Say what stays unproven until then.

## Renovate

- Each hold names its `D-NN` in its `description`. Lift a hold only by changing that decision first.
- Packages that `expo install --check` governs, TypeScript and Jest included, are off in Renovate. They move with `pnpm exec expo install --fix` during an SDK upgrade. Then check the TypeScript (D-21) and Jest (D-24) bounds by hand.
- When pnpm's `minimumReleaseAge` or `trustPolicy` fails a lockfile update, wait for the release to age. Don't add excludes to get it through.
- Majors wait for approval on the Dependency Dashboard issue.
- devDependency minor and patch updates merge themselves once `ci` is green, except lefthook. Nothing else does.
- GitHub Actions updates wait for the owner, because a tag's date is set by its publisher and can fake the 3-day age. Before the owner merges one, check that each new SHA belongs to the tag in its comment.

## Versions

`package.json` `version` and `app.json` `expo.version` change together, by hand, and `scripts/check-pins.test.mjs` fails when they differ. They stay 0.x until the first store release sets 1.0.0 (D-06).

## GitHub settings

Settings belong to the owner. Give one PowerShell block of `gh api` calls, or one numbered list for the web UI. Claude runs read calls only. `guard-git` blocks the common write commands as a seatbelt, not a sandbox. The only required status check is `ci`.
