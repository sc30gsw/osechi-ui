# AGENTS.md

Every row names its level and the check that holds it. In a daily or manual run, CI's `verify` job passes only when the jobs that together run every command of `vp run verify` have all passed. On a pull request or a push to `main` it says only that `static` passed.

While you iterate, two Vitest flags run fewer tests. This is advice, not a rule, and no check holds it. Neither flag replaces `vp run verify`, which no agent runs locally. CI runs it daily and by hand; `pull-request-push-main` says what a pull request runs. Step 1 of open-pull-request runs only the cheap checks.

- `vp test --changed origin/main` runs the tests whose imports reach a file changed since `origin/main`, and `vp test --changed` does the same for uncommitted changes. It misses a test that reaches the change another way. The core, playground and story tests read the packages that the global setup builds, so a change to a component such as `packages/core/src/Button.tsx` runs none of them. A test that reads a changed file from disk, or runs it as a child process, does not run either.
- `vp test --sinceLastRun` reruns the tests whose recorded dependencies changed since their last run, and the tests that failed. The first run records, so it runs every test. The browser and stories projects record no dependencies, and the global setup rebuilds the packages, so every test that reads them reruns. Add `--project node --project rules` to leave the browser and stories projects out.

Before you use ui-sdk, follow the `ui-sdk` skill in `.agents/skills/ui-sdk` and read `packages/core/node_modules/@ui-sdk/solid/docs/llms.txt`. To build a new behaviour, also search `packages/core/node_modules/@ui-sdk/solid/docs/core.md` by heading and read `rendering.md` next to it. This is advice, not a rule, and no check holds it.

<!-- node scripts/agents-md.ts puts the rules table here: one row for each file in .agents/rules, sorted by id. -->
