---
name: docs
description: Rules for Hikayehane docs, decision records, and task entries. Use before editing AGENTS.md, CLAUDE.md, files under .claude, or anything in docs.
---

# Docs

## Rules

- English with US style. Write with the `english-writing` skill when it's available.
- Short: a rule plus a one-line reason. Prefer lists and tables to paragraphs.
- Each fact lives in one place. Link to it instead of repeating it.
- Write only what the code can't tell a reader.
- No time estimates, schedules, or dates for the work.
- When a fact changes, rewrite it in place. Don't append a history.
- Public files may name private paths but never quote private content.

## Private files

All under `docs/private/`, gitignored:

| File | Holds |
|---|---|
| `product.md` | What the app does and for whom |
| `architecture.md` | The stack and how the parts fit |
| `decisions.md` | `D-NN` records |
| `tasks.md` | Open tasks only |
| `tasks-done.md` | One line per finished task |
| `plans/T-NN.md` | The plan for one task |

Add a new file only when nothing existing fits, and tell the owner. `docs/analysis/` is finished competitor research in Turkish; read it only when a task points to it.

## Decision record

```markdown
### D-NN Title
- Decision: what was chosen.
- Why: the reason, in one or two lines.
- Rejected: each alternative and why it lost.
```

Rejected options stay in the record, so a closed question isn't reopened without new evidence.

## Task entry

```markdown
### T-NN Title
- Status: open | in progress | blocked
- Goal: one sentence.
- Covers: the questions or areas, when the goal needs them.
- Output: the docs or code this task produces.
- Depends on: T-NN, or none.
```

The order of entries in `tasks.md` is the order to run them. An ID never changes and is never reused, so a new task takes the next free number wherever it sits in the file.

Finished tasks leave `tasks.md` and become one line in `tasks-done.md`: `T-NN Title: outcome (commit hash)`, without the hash when nothing was committed.
