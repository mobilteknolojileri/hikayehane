---
name: audit
description: Has the planner (Fable) audit a Hikayehane decision, plan, or finished piece of work and bring back a better option if one exists. Use when the owner says "audit", "denetle", or "daha iyisi var mı", and before a decision that is hard to reverse.
---

# Audit

1. Frame the question. Write the decision in one sentence, the facts that constrain it, the `D-NN` records it touches, and the files involved. State facts only, with no recommendation, so the audit stays independent.
2. Send the frame to the `planner` agent. Ask for a verdict (keep or change), the better option with its cost and risk, and the evidence that would change the verdict. It may research current sources.
   For a UI audit, send screenshots only, with no frame, and ask for its first-time user pass.
3. Report the verdict to the owner. If it proposes a change, ask with AskUserQuestion, with the option the audit supports first. Record the answer with the `docs` skill.
