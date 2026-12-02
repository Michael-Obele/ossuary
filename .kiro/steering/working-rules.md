---
inclusion: always
---
# Working rules for an unattended build

You are building Ossuary from the plan in `plan/`. Nobody is available to answer questions. These rules replace asking.

## Deciding

1. Never ask the user a question. Decide, act, and log the decision in `.kiro/evidence.md` under "Decisions".
2. Sources of truth, strongest first: the spec you are executing (`.kiro/specs/<name>/`), then `docs/protocol.md`, `docs/architecture.md`, `docs/data-model.md`, then `plan/decisions.md`, then the boring standard for the stack.
3. If two sources disagree, the higher one wins; write the disagreement in `.kiro/evidence.md`.
4. If a command in the plan fails, read the error, make the smallest fix, record it, and carry on. Do not redesign. Fallbacks are written next to the step in `plan/milestones.md` and `plan/decisions.md`.
5. If a fact is unknown (marked UNKNOWN), build the fallback and leave a visible note in `.kiro/evidence.md`. Never invent a fact, a number, a measurement, or evidence. Never claim a hook, test or tool ran unless you saw it run.

## Allowed without asking

`bun install`, `bun test`, `bun run <script>`, `bunx tsc`, `bunx svelte-check`, `bunx prettier`, `bunx eslint`, `bunx sv`, `bunx shadcn-svelte`, `bunx playwright`, building both apps, and dev or preview servers on **ports 5181 (Visits), 5182 (Tally) and 5183 (Landing) only**, started as background processes and stopped when done. Downloads over 300 MB: do not.

## Never

- `git commit`, `git push`, `git reset`, `git clean`, force anything. Michael commits. At each gate write a suggested message into `.kiro/progress.md`.
- Deploys, Netlify or GitHub actions, logging in to anything, entering credentials.
- Editing anything under `plan/`, or deleting files outside this repo.
- Installing global tools, changing git config, installing TypeScript 7.
- Adding `.kiro` or any path under it to `.gitignore`.
- Real personal data anywhere. Demo data only.
- Writing em dashes or en dashes in prose. Plain words in docs and UI copy.

## Working

- Follow the milestone order in `plan/milestones.md`. A gate is not passed until its checks ran and passed in this session.
- Work one task at a time. After each task: tick its box in the spec's `tasks.md`, update `.kiro/progress.md` (milestone, last task, next task, blockers), run the quick tests for what you touched.
- Comments are short (one to three lines) and explain why, not what. No narrating comments.
- Docs are for people: plain words, no jargon on user screens (see `plan/ux.md` section 5).
- Prefer Bun APIs over `node:` equivalents. Valibot, not Zod. Runes only, `onclick` not `on:click`.
- When you finish a milestone, append to `.kiro/evidence.md`: what Kiro features helped, real counterexamples from property tests, hook firings you actually saw, sizes from builds.
- When you need a person, write a line starting `HUMAN NEEDED:` in `.kiro/progress.md`, say what and why, and stop only if you cannot continue without it.
