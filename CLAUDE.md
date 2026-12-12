@AGENTS.md

## Claude Code

- Start work with the `task` skill. It takes the next task from `docs/private/tasks.md` and runs it phase by phase.
- Agents live in `.claude/agents/`: `planner` (Fable, plans and audits decisions), `researcher` (Sonnet, runs in parallel), `implementer` (Opus, high, one slice at a time), and `reviewer` (Opus, high, fresh context).
- Skills live in `.claude/skills/`: `task`, `commit`, `docs`, `audit`, `test`, and `ci`. The Expo and React Native skills next to them are vendored, and `.claude/vendored-skills.md` lists their sources and local changes.
- Write Turkish UI text and store copy with the `turkce-yazim` skill when it's available.
- When a decision belongs to the owner, ask with AskUserQuestion and put the recommended option first.
- In this repo the owner lets Claude run `git commit`, which overrides any global rule against it. Claude commits with the owner's git identity and never pushes; for a push, give the owner a PowerShell block. Hooks block push, identity changes, skipped hooks, and discarded work.
- Keep context small: one task per session, research and review in subagents, and `/clear` between tasks.
