---
name: open-pull-request
description: The steps every pull request in this repository goes through, in order, from the first commit until after it opens. Use before opening or updating any pull request, when a review round finishes, and when asked what a pull request still needs.
---

# Open a pull request

Work starts in pstack `poteto-mode`, with the playbook in `pstack/skills/poteto-mode/playbooks` for its kind. Every playbook ends with `pstack/skills/poteto-mode/playbooks/opening-a-pr.md`. This skill adds the repository's steps to that playbook and does not replace it. The design comes before the code. A feature runs pstack `architect` before its first code commit, and so does a refactor or a fix whose change crosses a function boundary, as `feature.md`, `refactoring.md` and `bug-fix.md` in those playbooks say. Work in a git worktree off the base branch, and keep unrelated work out of it.

Run the steps in order. Batch the fixes a step finds into as few commits as its skill allows, then go back to step 1 once for the batch.

The pstack skills come from the pstack plugin that `.claude/settings.json` enables. Only a person can start them as commands, so read `pstack/skills/<name>/SKILL.md` and follow it, from the installed plugin or from a clone of `cursor/plugins`. Read `/deslop` of `cursor-team-kit` the same way, as `cursor-team-kit/skills/deslop/SKILL.md` in a clone of `cursor/plugins`. Claude Code's manifest of that repository lists only `origin-apps` and `pstack`, so `.claude/settings.json` cannot enable `cursor-team-kit`. When a skill starts an agent that `.claude/agents` does not hold, start a general-purpose agent whose first instruction is to read `pstack/agents/<agent>.md` from the same place and act as it. Each agent the steps start runs on the model and the budget that pstack's model rule gives for its role. pstack `setup-pstack` writes that rule in the user's own configuration, never in this repository. A session that cannot start agents asks the person who started it to run steps 4 and 5, and leaves their lines in the body unfilled.

Read every skill, this one included, from the branch's own checkout: a copy the session loaded earlier may come from an older one.

## Each commit

Before each commit, follow `/deslop` over the diff of the working tree against `origin/<base branch>`. Write the commit message by pstack `technical-writing`, then pass it through pstack `unslop`.

## 1. Verify

Run only the cheap checks here. CI's `verify` job is the gate, so never run `vp run verify` locally (Q268).

```bash
vp check --deny-warnings
```

Then run the tests the branch adds or changes, and the `Run it` command of each check skill whose covered-code table covers a file the branch changes, where its engines can run.

Before the first push, run the two cheap projects that CI's `verify` reports last: `vp test run --project rules --project "component spec"`. They hold the repository's rules over components, tokens and conventions. When the branch changes a page of the playground, also run each e2e file under `apps/playground/tests` that reads that page before the pull request opens, in Chromium alone: `vp run e2e run --target chromium <file>` for a file in that folder, `vp run e2e:dev --target chromium <file>` for a file under `dev/`. When the branch exports a new component, run `apps/playground/tests/consumer.e2e.ts` the same way: it fails until a page of the playground renders the component and hands the consumer's ref to it.

Use `OSECHI_PACKAGES_BUILT=production` only after a run of the current source has built the packages once. Setting it before that reuses the previous `dist`, so the result does not describe the branch.

Last, with everything committed, run fallow's audit of the branch against its merge-base with its base branch:

```bash
vp run fallow:audit origin/<base branch>
```

Fix every error it reports. CI's `fallow` job runs the same check on the pull request. Then run `vp run check:fallow`, the whole-repository check that `verify` and the `static` job run: the audit reads only the changed files, so a test of the branch that crosses the health threshold fails `check:fallow` alone. Judge each warning as step 5 judges a finding below Medium. fallow warns with `weakened-tests` on each entry the branch adds to `.fallowrc.json`: a file that runs in the product belongs in `entry`, and a script, setup file or other tooling in `supportEntry`.

## 2. Correct

Follow pstack `correct`. It reads the repository's recent commits and reverts, this branch's review findings, `AGENTS.md`, the skills in `.agents/skills`, the comments that explain a workaround, and every correction the operator gave. Fix each class it finds at the highest level that works, in a commit of its own, and prove that its check fails on a real past mistake. A rule you add or change gets a row in `AGENTS.md` that names its check. Drop a row once its mistake cannot happen. Report each class to the person who started you with its evidence, the level you picked, and why a higher level did not work.

Then follow pstack `no-prose` in every pull request, over the project-owned agent-facing text the branch adds or changes. Leave out the skills `outsideSkills` and `kitSkills` name in `scripts/package-skills.ts`, whose files a lock pins by hash, every row of the `AGENTS.md` table and any skill text a test pins, since each states what its check holds. Run its ablation only over that text. When the branch changes no such text, report an empty scope and do nothing more. Commit what it changes in a commit of its own.

## 3. Verification skills

Bring the skills that verify the changed code in line with it before anyone reviews it, so the review covers them too. `verificationSkillKind` in `scripts/verification-skills.ts` says which kind each `verify-*` skill is.

- For each check skill whose covered-code table covers a changed file, follow pstack `maintain-formal-verification-skill`. That includes each `verify-formal-*` skill. The break its step 5 asks for is the one the CI receipt below runs, on the last code commit. Follow `create-formal-verification-skill` when the branch adds code whose promise a model, a prover or generated inputs can check and no skill checks it.
- For each app skill whose `features/README.md` lists a path the branch changes, follow pstack `maintain-verification-skill`. Its live pass is the drive that the skill's Launch section gives. Record that drive as video, as the skill's Evidence section says, so that the video itself shows what it verifies: the drive hides the rest of the page and names the component on screen with `focusOn`, switches each feature of the component off and on, and captions the state before and the state after with `caption`, both from `apps/playground/tests/support/captions.ts` (the check `recorded-drive-names-component` holds that the drive names them and captions a before and an after; the off and on of each feature is the reviewer's to read), and put the line that `videoLine` in `scripts/pull-request-text.ts` begins in `## Verification`. The text check of step 7 refuses a missing or stale one. Follow `create-verification-skill` when the branch adds an app a user touches and no skill drives it.
- Commit each skill's corrections in a commit of its own. A bug a skill finds is a fix commit of its own, with its test, and sends you back to step 1. So is a user path that the drive cannot reach. Add the test that drives it, then map it.
- Before you run a skill's check, run the text check of step 7 on a stub body. It lists each receipt the branch owes with the digest it owes. Keep an earlier receipt whose digest equals the owed one, and run the check only for the others (Q275).
- Take each receipt from CI, never from your own machine (Q340). End the message of the last code commit with the line `Skill-Checks: run` in its last paragraph, and push it. `.github/workflows/skill-checks.yml` starts on a push to a branch other than `main` only when its head commit message holds that line, so a push without it starts no job. It plans the check skills whose covered code the branch changes against `origin/main`, and runs `node scripts/run-skill-checks.ts <skill> --shard <index>/<count> --jobs 1` in a leg of its own for each shard of each, every break included (Q341), in all three engines. Its `receipts` job merges the shards' lines and prints one line, and fails for a skill with a missing shard. `gh api "repos/{owner}/{repo}/actions/workflows/skill-checks.yml/runs?head_sha=<head>"` names the run for the head, `gh api repos/{owner}/{repo}/actions/runs/<run>/jobs` names that job, and `gh api repos/{owner}/{repo}/actions/jobs/<job>/logs | grep -ao -e '- Skill checks: .*'` prints the line. Put it in `## Verification`. This is the sync commit that pstack's step 6 asks for; the skill records none. Drop an entry the text check of step 7 calls unneeded, which a stacked branch gets for a skill only its parent owes. For a skill still missing, run the workflow by hand with its `skills` and `ref` inputs. A failing leg is a bug the skill found: fix it as the third bullet says, end the fix commit's message with the same line, push, and read the next run. The text check of step 7 refuses a missing or stale receipt for each skill whose covered tree changed.

## 4. No comments

Follow pstack `no-comments` over `git diff origin/<base branch>...HEAD`. It starts `subagent_type: "comment-sicko"`. It is a pass of its own, beside the `/deslop` pass before each commit. After you fix its findings, start it again on the new commits, and repeat until a pass finds nothing to fix.

## 5. Review

Start two reviewers, each an agent of its own. The first instruction of one is to read and follow `.agents/skills/thermo-nuclear-review/SKILL.md`, and the first instruction of the other is to read and follow `.agents/skills/thermo-nuclear-code-quality-review/SKILL.md`. Give each `git diff origin/<base branch>...HEAD` and the full text of the changed files. Beside them, review the diff with `.agents/skills/review-solid2/SKILL.md`. `.agents/skills/thermos/SKILL.md` says how to merge their findings.

- State this bar and the next bullet in each reviewer's brief. A finding is Medium or higher only when it shows a concrete failure, and the reviewer gives its inputs and its result: wrong behaviour of the library, its build or its published files; a CI job that passes on such a failure or fails on correct code; or a command, script or message a contributor meets that fails on correct use of correct code, does harm or misleads them.
- A finding that shows no such failure is Low at most: a change of structure, a presumptive blocker of the quality rubric among them, or a way around a check the repository's own tests run. A way around a check stays Low, whatever its row says. When the AGENTS.md row of that check does not state what the check does not see, or no row names the check, the fix is to write that statement in this pull request, as a new row when there is none. A failure that the bypass lets through is a finding of its own, at its own severity. A statement adds no rule, so step 2's duties for a new rule do not apply to it, but a new row still needs the table's columns and its tag.
- Resolve every finding at Medium or higher here: fix it, or ask the person who started you whether to move it to a follow-up, which fits only a finding beyond what the pull request is for, or to accept it. You never move or accept one on your own judgement. A moved finding counts as a follow-up and an accepted one as dismissed, and neither is open.
- Judge each finding below Medium as fixed, follow-up or dismissed with a reason. You may open the pull request with them open, except a missing AGENTS.md statement, which is always fixed first. Record every judgement, every follow-up and the history of each round only in the coordinator's private notes, never in an issue or in this repository. The body gives only their counts.
- From round 3, a finding below Medium is a follow-up or dismissed, unless it is a missing or false `AGENTS.md` statement. Fix those statements in one commit that changes only `AGENTS.md` and whose parent is the head the round reviewed. Name that commit in both review lines, with the reviewed head beside it after `reviewedHeadNote` in `scripts/pull-request-text.ts`. That commit starts no next round (Q275). It only rewords the Rule cell of rows already in the table. A new row, or a changed level or Enforced by cell, goes through the next round as any other fix does, since what holds a row lives outside `AGENTS.md`, such as the tagged test the rules project asks of a `test` row.
- A small pull request gets one round, on the whole pull request, plus a round on the fix delta of any Medium it finds, and judges the findings below Medium of its rounds as from round 3 (Q266). A pull request is small when its diff against the base has at most 100 changed lines, added plus deleted, with lockfiles and generated files left out, and at most 5 files, no file under `formal/`, no new or changed public prop, part or export, and no change to the level of a rule or to an owner's decision. A pull request that grows past any of these limits is not small. Split a pull request that would grow past them into stacked pull requests, each branched from its parent as step 7 stacks it, so each stays reviewable (Q271).
- Fix all the findings of one round together, run step 3 for any covered code they change, then step 4 on the fixes.
- Set the scope of each next round and state it in the reviewers' brief. Round 1 covers the whole pull request. Round 2 covers the whole pull request when a fix changed structure, and otherwise the fix delta with every caller, shared layer and use of the same pattern it touches. From round 3 the scope is only the fix delta. A merge of the base branch that had conflicts adds to the scope how they were resolved (`git show --remerge-diff`), and a round of its own when nothing else is in scope; that round does not count toward round 3. The brief also asks the reviewers to check that each row of `AGENTS.md` the branch adds or changes states no more than the check it names.
- When round 3 or a later round still finds anything at Medium or higher, stop and ask the person who started you whether to fix it here, move it to a follow-up, or accept it.
- Stop once a round leaves nothing at Medium or higher open and comment-sicko is clean on the same commit. After that commit the pull request's own commits change nothing but the one commit of `AGENTS.md` statements above; anything else goes through steps 4 and 5 again as the next round, scoped to what it adds, and counts toward round 3 unless it is a conflicted merge's round of its own.

## 6. Statechart

For each TLA+ model the branch adds or changes, a file that `modelFilePatterns` in `scripts/formal-verification.ts` matches, follow the method of pstack `statechart`, with TLC as its checker:

```bash
node scripts/chart-model.ts formal/tabs/RovingList.tla
```

It copies the model's modules into a scratch folder, writes beside them a module that pins the setup the chart draws and a config that points its `SPECIFICATION` at it, then prints the spec, the config, the model's view and the two variables. Read pstack `statechart` and follow it with those; the repository writes down none of its commands, options or paths, because they change between its releases. The chart's config draws the setup the playground renders, which keeps it inside the plugin's state budget. The whole space of each model is checked by its `verify-formal-*` skill, whose receipt step 3 takes from CI, so a rule that breaks only in a setup the chart leaves out fails that run before this step.

When a rule breaks:

- Replay its path against the real code first, one step for each action, as a test or a live repro. A step that cannot happen in the code means the model is wrong: fix the model, and say what was wrong. When every step can happen it is a bug in the code: name the commit that introduced it, tell the path in the code's own words, and state the harm in one sentence.
- Fix it in a commit with its test. Keep a verification change, a model, a view, a chart's setup or a skill, in a commit of its own, apart from that fix. Then go back to step 1, and run this step again, until no rule breaks.
- Never weaken a rule or a model to make it pass, as pstack `create-formal-verification-skill` and `maintain-formal-verification-skill` both say. A rule that still breaks is a finding, not a thing to narrow away.

Once every rule holds, show that the check can still fail: break the code a rule guards, confirm the chart marks it, run the text check of step 7 on a body that holds that red chart and no `- Still breaks:` line, and confirm it refuses the body with `A chart in the body marks where <rule> breaks` for the rule you broke. Other problems it reports, such as a review line still `PENDING` or `OSECHI_PRIVATE_TERMS` unset, do not count. Without that refusal the check no longer reads the chart's marks or legend, so fix `problemsOf` before you go on. Then drop the break. The pull request shows the final chart of each model. A chart with a break mark goes in the body only when a rule still breaks and you cannot fix it; the body then gives the rule, the reader's sentence for it, the path as the report numbers it, and why it remains, for the person who started you to decide. `problemsOf` in `scripts/pull-request-text.ts` holds that.

## 7. Open it

- Stack the branch on the pull request it builds on and target that branch, or `main` when it builds on nothing unmerged. Before you open it, and before you tell the person it can merge, ask GitHub whether the pull request it builds on has merged: `gh api repos/{owner}/{repo}/pulls/<n> --jq .merged`. A pull request that targets the branch of a parent that has since merged lands on that branch only and never reaches `main`. Once the pull request it builds on has merged, target `main`, and do not merge `main` into the branch for that alone: main's ruleset does not require a branch to be up to date, so the pull request merges as it is, behind `main` or not, and main's own CI on the push of the merge is the check of the combination. Merge `main` in only when GitHub reports a conflict with it, or when a required check's failure asks for `main`'s newer state, such as `newest-releases` failing on a pin behind once its `build(deps)` pull request has landed: a re-run of a check uses the commit of the event that started it, the pull request's old merge with `main`, so the check needs a new test merge. A new push, or closing and reopening the pull request, also makes GitHub build one; this repository merges `main`. Make it a merge commit through the commit-msg hook (no `--no-verify`). When committing as Claude Code, end its message with the `Claude-Session:` and `Co-Authored-By:` lines in one last paragraph, as every Claude Code commit's message does, or the text check refuses it.
- Write the title by the title rule of `pstack/skills/poteto-mode/playbooks/opening-a-pr.md`, and the body as the one-minute briefing in the sections it names, for the whole pull request against its base branch, never only for the commits since the last body. Write both by pstack `technical-writing`, then pass them through pstack `unslop`.
- Follow pstack `blast-radius` over the pull request, and write in `## Blast Radius` the one fact the change is safe because of, how far you proved it, and each risk it keeps. `## Scope` says what the change covers and leaves out, and holds no blast radius. The text check accepts `## Blast Radius` only between `## Tradeoffs` and `## Verification`, and does not require it, because the playbook drops an empty section. When a review round corrects a statement that the body repeats, correct it in every section of the body that repeats it, `## Blast Radius` among them, before you open or update the pull request.
- `## Verification` holds the lines that `reviewLines` in `scripts/pull-request-text.ts` begins and the line `receiptLine` in `scripts/pull-request-text.ts` begins, the Thermos one with the counts of the findings judged fixed, follow-up or dismissed, any at Medium or higher that was moved or accepted among them, and the chart of each model from step 6. It also holds, for each app skill of step 3, the line that `videoLine` in `scripts/pull-request-text.ts` begins. Take each claim about what a check found, or what a break did, from the report of the run at the head the body names, not from an earlier report or from memory.
- A video reaches the docs repository after the push of the pull request that it shows, and the owner's bot hears of a body edit, never of a push to another repository. So in the turn that pushes a video to `notes/evidence/pr-<N>/` there, edit the pull request's body: write the Video line for the commit the video shows, and keep the `<!-- evidence-video -->` marker and every `<!-- evidence-video:… -->` block after it as they are. `.github/workflows/evidence-video-pr.yml` tells the bot of that edit, and of each opening, reopening and push, but not while the pull request conflicts with its base, since GitHub runs no pull request workflow then, and the bot attaches the videos the body lacks. A body edit that changes no text fires nothing, so when the Video line would stay as it is, tell the person who started you to ask the bot to attach the video.
- Write the title and the body to a file, check them with the command below, and fix what it reports. This local run is the only text check: no CI job runs it, because the cloud environment rewrites the footer of an opened pull request, so a check of the opened text would fail on every pull request. So run it again, on the text the pull request will carry, before every later push to it, a review round's fixes and a merge of `main` among them, and before every edit of its title or body.

  ```bash
  node scripts/check-pull-request-text.ts --file <file> --base <base branch>
  ```

- Before creating, run `node scripts/check-duplicate-pull-request-title.ts --title <title>`. When it fails, update or reopen the pull request it names; never close an open pull request to open a replacement with the same title or a near-identical one. Fix a mis-typed Conventional commit on that branch (revert it and recommit with the right type), or reopen the closed pull request on that head.
- Open it ready, with `gh pr create --title <title> --body-file <body>` or the PR tool. Read the body back. If the tool changed the footer, restore the body with `gh pr edit --body-file <body>` or the tool's update.

## 8. Reflect

After it opens, follow pstack `reflect` over the whole transcript of the session. Show the person who started you its Accepted, Rejected and Backlog lists, with the destination of each edit, and edit no skill before they approve.

- An accepted edit of a skill in `.agents/skills` changes that skill.
- An accepted edit of a plugin's skill changes a copy, never the installed plugin. Copy the skill folder to `~/.claude/skills/<skill>`, or to `.agents/skills/<skill>` with its link in `.claude/skills` when the repository is to keep it.
- A Backlog item becomes a check through step 2.

Reflect opens no pull request and pushes nothing. Its edits and checks go into the next pull request.

## Merge status

Each time a task on the pull request ends, tell the person who started you whether it can merge now and, if not, what blocks it. A task ends when the pull request opens, a push lands, CI finishes or a review round ends.

Each time, run `node scripts/check-bot-review-replies.ts <pull request>`. It lists each review thread a bot opened that has no answer after its latest finding: no reply by an account that is not a bot and no `Resolved` reply by the bot. The latest finding is the thread's first comment, or the bot's last reply in the thread that opens with 🔴 or 🟡, which reopens a thread already answered. Fix each finding it lists, or reply in its thread with the reason it stays, then run it again. While it exits with any status but 0, report the pull request as not ready to merge, exit 2 included, which means it could not read the comments: no CI job runs this check, so only these steps hold the merge. A bot that comments after the run is seen only by the next one.

Each time, also run `node scripts/check-duplicate-pull-request-title.ts --title <title> --except <pull request>` with the pull request's current title. When it fails, close or retitle this pull request and update or reopen the one it names; never leave two open pull requests with the same title or a near-identical one.

While more commits are planned for the pull request, push each milestone so the work is safe, and give the CI verdict only on the last head, after step 8. A CI result on an earlier head goes stale with the next push, so report it as pending, not as a verdict.

## What this skill does not cover

Watching the pull request. Opening it starts no babysit. When the person who started you asks you to watch it, read `pstack/skills/poteto-mode/playbooks/babysit.md` before the first poll, declare its mode in that first reply, and follow it. At each poll, run `node scripts/check-bot-review-replies.ts <pull request>` and fix or answer each thread it lists, and run `node scripts/check-duplicate-pull-request-title.ts --title <title> --except <pull request>`, as Merge status says. This repository never rebases, so one babysit rule changes here. Where babysit reports a stale base and stops, a branch GitHub reports only `behind` its base needs nothing: main's ruleset does not require branches to be up to date, so it merges as it is, and main's own CI on the push of the merge is the check of the combination. Merge the base branch in only when GitHub reports a conflict with it, or when a required check's failure asks for the base's newer state, as `newest-releases` does once the `build(deps)` pull request it names has landed, since a re-run tests the old test merge (a new push or closing and reopening the pull request would also build a new one; this repository merges): make a merge commit through the commit-msg hook (no `--no-verify`; when committing as Claude Code, end its message with the `Claude-Session:` and `Co-Authored-By:` lines in one last paragraph), resolve any conflict in it, run the text check of step 7 with `--file` before you push it, push it, and give the CI verdict on that head. A pushed Claude Code commit without the trailer stays in the pull request, and only a force-push would remove it. Never rebase. That merge adds a review round, as step 5 says.

Merging. A person merges, with a merge commit: a squash leaves out the commits the verification skills were confirmed against.
