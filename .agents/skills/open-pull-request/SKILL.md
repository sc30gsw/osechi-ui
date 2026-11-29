---
name: open-pull-request
description: The steps every pull request in this repository goes through, in order, from the first commit until after it opens. Use before opening or updating any pull request, when a review round finishes, and when asked what a pull request still needs.
---

# Open a pull request

Run the steps in order. Batch the fixes a step finds into as few commits as you can, then go back to step 1 once for the batch.

The pstack skills come from the pstack plugin that `.claude/settings.json` enables. Only a person can start them as commands, so read `pstack/skills/<name>/SKILL.md` and follow it, from the installed plugin or from a clone of `cursor/plugins`. When a skill starts an agent that `.claude/agents` does not hold, start a general-purpose agent whose first instruction is to read `pstack/agents/<agent>.md` from the same place and act as it. A session that cannot start agents asks the person who started it to run steps 4 and 5, and leaves their lines in the body unfilled.

## 1. Verify

```bash
vp run verify
```

Then run the `Run it` command of each `verify-*` skill whose covered-code table covers a file the branch changes.

Last, with everything committed, run fallow's audit of the branch against its merge-base with its base branch:

```bash
vp run fallow:audit origin/<base branch>
```

Fix every error it reports. CI's `fallow` job runs the same check on the pull request. Judge each warning as step 5 judges a finding below Medium. fallow warns with `weakened-tests` on each entry the branch adds to `.fallowrc.json`: a file that runs in the product belongs in `entry`, and a script, setup file or other tooling in `supportEntry`.

## 2. Correct

Follow pstack `correct` over this branch: its commits, its review findings and every correction the operator gave. A rule you add gets a row in `AGENTS.md` that names its check, and that check fails first on the mistake.

## 3. Verification skills

Bring the skills that verify the changed code in line with it before anyone reviews it, so the review covers them too.

- pstack `maintain-verification-skill` for each `verify-*` skill whose covered-code table covers a changed file, and `create-verification-skill` when the branch adds behaviour a user can see that no skill drives.
- pstack `maintain-formal-verification-skill` for each `verify-formal-*` skill whose covered code changed, and `create-formal-verification-skill` when the branch adds code whose promise a model or a prover can check and no skill checks it.
- Run each skill's mutation checks once, on the last code commit, with the commands they give. Commit each skill's corrections in a commit of its own. A bug a skill finds is a fix commit of its own, with its test, and sends you back to step 1.

## 4. No comments

Follow pstack `no-comments` over `git diff origin/<base branch>...HEAD`. It starts `subagent_type: "comment-sicko"`, and it takes the place of the `/deslop` pass that pstack's opening-a-pr playbook asks for. After you fix its findings, start it again on the new commits, and repeat until a pass finds nothing to fix.

## 5. Review

Start two reviewers, each an agent of its own. The first instruction of one is to read and follow `.agents/skills/thermo-nuclear-review/SKILL.md`, and the first instruction of the other is to read and follow `.agents/skills/thermo-nuclear-code-quality-review/SKILL.md`. Give each `git diff origin/<base branch>...HEAD` and the full text of the changed files. Beside them, review the diff with `.agents/skills/review-solid2/SKILL.md`. `.agents/skills/thermos/SKILL.md` says how to merge their findings.

- State this bar and the next bullet in each reviewer's brief. A finding is Medium or higher only when it shows a concrete failure, and the reviewer gives its inputs and its result: wrong behaviour of the library, its build or its published files; a CI job that passes on such a failure or fails on correct code; or a command, script or message a contributor meets that fails wrongly, does harm or misleads them.
- A finding that shows no such failure is Low at most: a change of structure, a presumptive blocker of the quality rubric among them, or a way around a check the repository's own tests run. A way around a check is Low only when the AGENTS.md row of that check states what the check does not see; when there is no such row or it does not say so, writing that statement in this pull request is the finding's fix.
- Resolve every finding at Medium or higher here: fix it, move it to a follow-up when it is beyond what the pull request is for, or accept it when the person who started you says so. A moved finding counts as a follow-up and an accepted one as dismissed, and neither is open.
- Judge each finding below Medium as fixed, follow-up or dismissed with a reason. A missing AGENTS.md statement is always fixed. You may open the pull request with them open. Record every judgement, every follow-up and the history of each round only in the coordinator's private notes, never in an issue or in this repository. The body gives only their counts.
- Fix all the findings of one round together, run step 3 for any covered code they change, then step 4 on the fixes.
- Set the scope of each next round and state it in the reviewers' brief. Round 1 covers the whole pull request. Round 2 covers the whole pull request when a fix changed structure, and otherwise the fix delta with every caller, shared layer and use of the same pattern it touches. From round 3 the scope is only the fix delta. A merge of the base branch that had conflicts adds to the scope how they were resolved (`git show --remerge-diff`), and a round of its own when nothing else is in scope; that round does not count toward round 3.
- When round 3 or a later round still finds anything at Medium or higher, stop and ask the person who started you whether to fix it here, move it to a follow-up, or accept it.
- Stop once a round leaves nothing at Medium or higher open and comment-sicko is clean on the same commit. What may follow it is what `filesAfterReview` in `scripts/pull-request-text.ts` and the text check allow; anything else goes through steps 4 and 5 again as the next round, scoped to what it adds.

## 6. Statechart

For each tla-ts model the branch adds or changes, a file that `modelFilePatterns` in `scripts/formal-verification.ts` matches, follow the method of pstack `statechart`, with tla-ts as its checker:

```bash
node scripts/chart-model.ts formal/tabs/roving-list.model.ts
```

It compiles the model with tla-ts into a scratch folder, writes beside the spec a module that pins the setup the chart draws, a config that points its `SPECIFICATION` at it, and the shim that answers as tla2tools does, then prints the spec, the config, the model's view and the two variables. Read pstack `statechart` and follow it with those; the repository writes down none of its commands, options or paths, because they change between its releases. The chart's config draws the setup the playground renders, which keeps it inside the plugin's state budget. The whole space of each model is checked by its `verify-formal-*` skill in step 1, so a rule that breaks only in a setup the chart leaves out fails that step before this one.

When a rule breaks:

- Replay its path against the real code first, one step for each action, as a test or a live repro. A step that cannot happen in the code means the model is wrong: fix the model, and say what was wrong. When every step can happen it is a bug in the code: name the commit that introduced it, tell the path in the code's own words, and state the harm in one sentence.
- Fix it in a commit with its test. Keep a verification change, a model, a view, a chart's setup or a skill, in a commit of its own, apart from that fix. Then go back to step 1, and run this step again, until no rule breaks.
- Never weaken a rule or a model to make it pass, as pstack `create-formal-verification-skill` and `maintain-formal-verification-skill` both say. A rule that still breaks is a finding, not a thing to narrow away.

Once every rule holds, show that the check can still fail: break the code a rule guards, confirm the chart marks it, run the text check of step 7 on a body that holds that red chart and no `- Still breaks:` line, and confirm it refuses the body with `A chart in the body marks where <rule> breaks` for the rule you broke. Other problems it reports, such as a review line still `PENDING` or `SOLIX_PRIVATE_TERMS` unset, do not count. Without that refusal the check no longer reads the chart's marks or legend, so fix `problemsOf` before you go on. Then drop the break. The pull request shows the final chart of each model. A chart with a break mark goes in the body only when a rule still breaks and you cannot fix it; the body then gives the rule, the reader's sentence for it, the path as the report numbers it, and why it remains, for the person who started you to decide. `problemsOf` in `scripts/pull-request-text.ts` holds that.

## 7. Open it

- Stack the branch on the pull request it builds on and target that branch, or `main` when it builds on nothing unmerged.
- Write the title by the title rule of `pstack/skills/poteto-mode/playbooks/opening-a-pr.md`, and the body as the one-minute briefing in the sections it names. `## Verification` holds the lines that `reviewLines` in `scripts/pull-request-text.ts` begins, the Thermos one with the counts of the findings judged fixed, follow-up or dismissed, any at Medium or higher that was moved or accepted among them, and the chart of each model from step 6.
- Write both to a file and check it as CI will check the opened pull request, and fix what it reports:

  ```bash
  node scripts/check-pull-request-text.ts --file <file> --base <base branch>
  ```

- Open it ready, with `gh pr create --title <title> --body-file <body>` or the PR tool. Read the body back. If the tool changed the footer, restore the body with `gh pr edit --body-file <body>` or the tool's update.

## 8. Reflect

After it opens, follow pstack `reflect` over the session. Each lesson the person who started you approves goes into the next pull request: an edit of a skill in `.agents/skills`, or a check through step 2 when one can hold it.

## What this skill does not cover

Merging. A person merges, with a merge commit: a squash leaves out the commits the verification skills were confirmed against.
