# AGENTS.md

A rule of this repository is a type, a lint rule, a hook or a test, and its failure message says what to do. This file lists no rules. When a mistake happens twice, add a check that fails on it, at the first of these levels that can hold it: types and architecture, lint, a test, a `verify-*` skill in `.agents/skills`. `.agents/skills/open-pull-request/SKILL.md` is the process of a pull request.

## What only a Claude Code hook refuses

Another tool runs none of these hooks, so follow them there by yourself. Each is a `PreToolUse` hook in `.claude/settings.json`.

- Never run `git stash`. Every worktree shares one list of stashes. Commit work in progress to your own branch.
- Stop only the processes you started, by pid, never by name.
- Never pass `--no-verify`, rebase, or merge or approve a pull request. Never force-push, which the `pre-push` hook refuses for every tool.
- Leave the settings of the forge, its sync, its approvals and its merge queue to the owner.
- Upload no asset to this repository with `src asset push`, since the repository is public.
- Open a pull request only with `node scripts/open-checked-pull-request.ts`.
- Repeat a run on TanStack Source one job at a time, with `--job`.
- Name the model and the effort in each call that starts an agent.

## Advice

- `vp test --changed origin/main` runs the tests whose imports reach a changed file. The core, playground and story tests read built packages, so a change to a component runs none of them.
- No agent runs `vp run verify` locally. CI runs it daily and by hand.
- Before you use ui-sdk, follow `.agents/skills/ui-sdk/SKILL.md`.
