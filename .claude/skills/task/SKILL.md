---
name: task
description: Runs the next Hikayehane task phase by phase, from research and planning through tests, implementation, review, verification, commit, and handoff. Use when the owner says "start", "next task", "devam", "başla", or names a T-NN id.
---

# Task

One task per session. Open tasks are in `docs/private/tasks.md` in the order to run them, plans in `docs/private/plans/T-NN.md`, and finished tasks in `docs/private/tasks-done.md`. Write every doc change with the `docs` skill.

## Phases

Finish each phase before starting the next, and tell the owner in one line when a phase ends.

1. Pick. Take the task the owner names, or the first open task in the file whose dependencies are done. Set its status to `in progress`.
2. Research. Answer a question yourself when one file or one page settles it. Give each question that needs several sources to a `researcher` agent, which runs on a cheaper model and keeps this context small. Brief each one fully the first time, and start them in one message so they run in parallel. When a researcher reports a blocked source, read it yourself. Skip this phase when nothing is open.
3. Plan and audit. Give the task, the research, and the related `D-NN` records to the `planner`. Save its plan to `plans/T-NN.md`. Ask the owner every question in the plan with AskUserQuestion, recommended option first, and record each answer as a decision.
4. Implement. Give each slice to its own `implementer`, which writes the slice's tests first. Do a slice yourself, tests first, when it's a handful of edits. Slices run one after another, except slices the plan marks `parallel`, which run at the same time.
5. Review. Start one `reviewer` per lens in parallel, and give each the list of changed files. Correctness and tests always apply. Add security and privacy, or accessibility and simplicity, when the change touches them. Fix each confirmed finding, then run the lenses that had findings once more. If findings remain after that, ask the owner.
6. Verify. Run the gates in `AGENTS.md` and show their output.
   - UI: run the app and capture every changed screen. On the owner's machine the `mumu` skill drives the Android emulator. Give the screenshots alone to the `planner` and ask what a first-time user wouldn't understand, then fix what it finds.
   - Sound: an emulator can't judge recording or playback, so write a short checklist for the owner to run on a real phone.
7. Close. Update the docs the task changed. If tracked files changed, commit with the `commit` skill. Move the task to `tasks-done.md` as one line. Name the next task and suggest `/clear`.

A task whose output is only decisions and docs stops after phase 3: write them, then close. If the folder isn't a git repository yet, skip the commit.

## Rules

- No time estimates, schedules, or dates for the work.
- When the plan and the code disagree, stop and ask the owner.
- Keep the main context small: subagents return short reports, and long output stays in files.
