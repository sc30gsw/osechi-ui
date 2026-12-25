import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { sharedSkills } from "#/scripts/agent-kit.ts";
import { modelFilePatterns } from "#/scripts/formal-verification.ts";
import { formalSkillPrefix, skillDocuments } from "#/scripts/verification-skills.ts";
import { failureLines } from "#/scripts/newest-releases.ts";
import { kitSkills, outsideSkills } from "#/scripts/package-skills.ts";
import { lineLimit } from "#/scripts/pull-request-text.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const openPullRequest = ".agents/skills/open-pull-request/SKILL.md";
const reviewStep = /^(## 5\. Review[\s\S]*?)(?=^## )/m;
const rubrics = [
  ".agents/skills/thermo-nuclear-review/SKILL.md",
  ".agents/skills/thermo-nuclear-code-quality-review/SKILL.md",
];
const solidReview = ".agents/skills/review-solid2/SKILL.md";
const reviewChecklist = "## Review checklist";

const steps = [
  "1. Verify",
  "2. Correct",
  "3. Verification skills",
  "4. No comments",
  "5. Review",
  "6. Statechart",
  "7. Open it",
  "8. Reflect",
];
const pointers = [
  "`receiptLine` in `scripts/skill-receipt.ts`",
  "`modelFilePatterns` in `scripts/formal-verification.ts`",
  "`verificationSkillKind` in `scripts/verification-skills.ts`",
  "`reviewLines` in `scripts/pull-request-text.ts`",
  "`reviewedHeadNote` in `scripts/pull-request-text.ts`",
  "`pstack/skills/poteto-mode/playbooks/opening-a-pr.md`",
];

const braces = /\{([^{}]*)\}/;

function spellingsOf(pattern: string): string[] {
  const group = braces.exec(pattern);
  if (group === null) return [pattern];
  return group[1].split(",").flatMap((choice) => spellingsOf(pattern.replace(group[0], choice)));
}

function read(path: string): string {
  return readFileSync(join(repositoryRoot, path), "utf8");
}

test("open-pull-request has its eight steps in order, with the verification skills before the review, and points at the rules the checks hold instead of copying them", () => {
  const text = read(openPullRequest);
  const headings = text
    .split("\n")
    .filter((line) => /^## \d/.test(line))
    .map((line) => line.slice(3));

  expect(headings).toEqual(steps);
  expect(text).toContain(`\`${formalSkillPrefix}*\``);
  for (const pointer of pointers) expect(text).toContain(pointer);
  for (const pattern of modelFilePatterns.flatMap((each) => [each, ...spellingsOf(each)]))
    expect(text).not.toContain(pattern.replace("**/", ""));
  expect(text).not.toMatch(new RegExp(`\\b${lineLimit}\\b`));
});

const introduction = "Open a pull request";
const skillsOfThePlaybooks = [
  {
    part: introduction,
    names: [
      "pstack `poteto-mode`",
      "`pstack/skills/poteto-mode/playbooks/opening-a-pr.md`",
      "pstack `architect` before its first code commit",
      "`cursor-team-kit/skills/deslop/SKILL.md`",
      "pstack `setup-pstack`",
    ],
  },
  { part: "Each commit", names: ["`/deslop`", "pstack `technical-writing`", "pstack `unslop`"] },
  {
    part: "2. Correct",
    names: [
      "pstack `correct`",
      "in a commit of its own",
      "pstack `no-prose` in every pull request",
      "`outsideSkills` and `kitSkills` name in `scripts/package-skills.ts`",
      "every row of the `AGENTS.md` table and any skill text a test pins",
      "report an empty scope",
    ],
  },
  { part: "4. No comments", names: ["pstack `no-comments`", "beside the `/deslop` pass"] },
  {
    part: "7. Open it",
    names: [
      "pstack `technical-writing`",
      "pstack `unslop`",
      "pstack `blast-radius`",
      "`## Blast Radius`",
    ],
  },
  {
    part: "8. Reflect",
    names: ["pstack `reflect`", "pstack `correct`", "pstack `no-prose`"],
  },
  {
    part: "What this skill does not cover",
    names: ["`pstack/skills/poteto-mode/playbooks/babysit.md`"],
  },
];
const modelRuleFile = "pstack-models";

function partsOf(text: string): Map<string, string> {
  return new Map(
    text
      .split(/^#{1,2} /m)
      .slice(1)
      .map((part) => [part.slice(0, part.indexOf("\n")), part]),
  );
}

test("open-pull-request commits skill corrections before it asks for their receipt", () => {
  const text = read(openPullRequest);
  const step = text.slice(
    text.indexOf("## 3. Verification skills"),
    text.indexOf("## 4. No comments"),
  );
  const corrections = step.indexOf("Commit each skill's corrections");
  const receipt = step.indexOf("Put it in `## Verification`");

  expect(corrections).not.toBe(-1);
  expect(receipt).not.toBe(-1);
  expect(corrections).toBeLessThan(receipt);
});

test("open-pull-request runs each skill that pstack's playbooks ask of a pull request, in the part that asks for it, and names pstack's model rule only by its name", () => {
  const text = read(openPullRequest);
  const parts = partsOf(text);
  const missing = skillsOfThePlaybooks.flatMap(({ part, names }) =>
    names
      .filter((name) => !(parts.get(part) ?? "").includes(name))
      .map((name) => `${part}: ${name}`),
  );

  expect(missing).toEqual([]);
  expect(text).not.toContain(modelRuleFile);
});

test("the review step of open-pull-request starts each reviewer from its rubric's path, so any agent can run it, and reviews the diff with review-solid2", () => {
  const step = reviewStep.exec(read(openPullRequest))?.[1] ?? "";
  const firstInstruction = /first instruction[^.`]* is to read and follow `([^`]+)`/g;

  expect([...step.matchAll(firstInstruction)].map(([, path]) => path).sort()).toEqual(
    [...rubrics].sort(),
  );
  expect(step).toContain(`\`${solidReview}\``);
});

test("review-solid2 reviews the diff against the review checklist of the kit's solid-2 skill, which has one", () => {
  const named = kitSkills
    .map((name) => `${sharedSkills}/${name}/SKILL.md`)
    .filter((path) => read(solidReview).includes(`\`${path}\``));

  expect(named.length).toBe(1);
  expect(
    read(named[0] ?? "")
      .split("\n")
      .some((line) => line.startsWith(reviewChecklist)),
  ).toBe(true);
});

const ownersRules = [
  {
    part: "1. Verify",
    names: [
      "CI runs on the pull request only",
      "Run no CI job here",
      "Then push and open the pull request at once, as step 7 says",
      "read each CI job at its head and fix from its log",
    ],
  },
  {
    part: "3. Verification skills",
    names: [
      "Before you run a skill's check, run the text check of step 7 on a stub body",
      "Keep an earlier receipt whose digest equals the owed one, and run the check only for the others",
      "Take each receipt from CI, never from your own machine",
    ],
  },
  {
    part: "5. Review",
    names: [
      "From round 3, a finding below Medium is a follow-up or dismissed, unless it is a missing or false `AGENTS.md` statement",
      "Fix those statements in one commit that changes only `AGENTS.md` and `.agents/rules` and whose parent is the head the round reviewed. Name that commit in both review lines, with the reviewed head beside it",
      "That commit starts no next round",
      "It only rewords the Rule cell of rows already in the table. A new row, or a changed level or Enforced by cell, goes through the next round as any other fix does, since what holds a row lives outside `AGENTS.md`, such as the tagged test the rules project asks of a `test` row",
      "A small pull request gets one round, on the whole pull request, plus a round on the fix delta of any Medium it finds, and judges the findings below Medium of its rounds as from round 3",
      "at most 100 changed lines, added plus deleted, with lockfiles and generated files left out, and at most 5 files, no file under `formal/`, no new or changed public prop, part or export, and no change to the level of a rule or to an owner's decision",
      "A pull request that grows past any of these limits is not small",
      "Split a pull request that would grow past them into stacked pull requests",
      "change nothing but the one commit of `AGENTS.md` statements above",
    ],
  },
  {
    part: "7. Open it",
    names: [
      "for the whole pull request against its base branch",
      "from the report of the run at the head the body names",
      "ask GitHub which branch the pull request it builds on merged into",
      "`node scripts/check-pull-request-status.ts <pull request>` of Merge status reads the base, any conflict and the required checks",
      "Merge it in only when the status check says to",
      "When committing as Claude Code, end its message with the `Claude-Session:` and `Co-Authored-By:` lines in one last paragraph",
      "correct it in every section of the body that repeats it",
    ],
  },
  {
    part: "8. Reflect",
    names: [
      "Its output is a list of candidates",
      "architecture, a type, a lint or CI check whose error names the fix, or a test as that check through pstack `correct`",
      "prove it fails on a real past mistake",
      "Delete or reduce its prose through pstack `no-prose`. Do both before you show the list",
      "Keep a candidate that no check fits in the words reflect gave it. It is not Rejected for that reason",
      "Show the owner the Accepted, Rejected and Backlog lists, with each Accepted item phrased as the check that holds it",
      "Edit no skill before the owner approves",
      "Approved edits and checks go into the next pull request",
    ],
  },
  {
    part: "Merge status",
    names: [
      "Each time a task on the pull request ends, run `node scripts/check-pull-request-status.ts <pull request>`",
      "whether it can merge now",
      "give the CI verdict only on the last head",
      "a `PENDING` or an older head's result is not a verdict",
    ],
  },
  {
    part: "What this skill does not cover",
    names: [
      "before the first poll, declare its mode in that first reply",
      "a branch GitHub reports only `behind` its base needs nothing",
      "When the status check names a conflict, or a failed `newest-releases` whose pin's `build(deps)` pull request has landed, merge the base branch in: make a merge commit through the commit-msg hook (no `--no-verify`; when committing as Claude Code, end its message with the `Claude-Session:` and `Co-Authored-By:` lines in one last paragraph), resolve any conflict in it",
      "run the text check of step 7 with `--file` before you push it, push it, and give the CI verdict on that head",
      "Never rebase.",
      "That merge adds a review round",
    ],
  },
];

test(
  "open-pull-request merges main into a pull request whose required newest-releases check failed on a pin behind, which is what that check's failure asks for once its build(deps) pull request lands",
  { tags: ["rule:agents-skills-open-pull-request"] },
  () => {
    const behind = { kind: "behind", message: "playwright: 1.63.0 is behind 1.65.1." } as const;
    const advice = failureLines([behind], "main");
    const parts = partsOf(read(openPullRequest));

    expect(advice.at(-1)).toContain("then merge main into this branch");
    expect(parts.get("What this skill does not cover")).toContain(
      "a failed `newest-releases` whose pin's `build(deps)` pull request has landed",
    );
  },
);

const staleness =
  /\bup[ -]to[ -]date\b|\bout[ -]of[ -]date\b|\blag(?:s|ged|ging)?\b|(?<!\bpin `?)\bbehind\b/i;
const mergesTheBaseIn =
  /\b(?:merg(?:e|es|ing)\s+(?:in\s+)?(?:`main`|main\b|the base\b)|bring(?:s|ing)?\b[^.]*?\bup[ -]to[ -]date\b)/i;
const onlyWhenUpToDate =
  /\b(?:merges? only|only merges?)\b[^.]*?\bup[ -]to[ -]date\b|\b(?:must|has to|have to|needs? to) be\s+up[ -]to[ -]date\b/i;
const negationRightBefore = /\b(?:do not|don't|does not|need not|never|not)\s+(?:\S+\s+){0,2}$/i;

function negated(sentence: string, rule: RegExp): boolean {
  const found = rule.exec(sentence);
  if (found === null) return false;
  return negationRightBefore.test(sentence.slice(0, found.index));
}

function sentencesOf(text: string): string[] {
  return text
    .replace(/```[\s\S]*?```/g, "")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence !== "");
}

function asksToMergeTheBase(sentence: string): boolean {
  return (
    staleness.test(sentence) &&
    mergesTheBaseIn.test(sentence) &&
    !negated(sentence, mergesTheBaseIn)
  );
}

function asksToBeUpToDate(sentence: string): boolean {
  return onlyWhenUpToDate.test(sentence) && !negated(sentence, onlyWhenUpToDate);
}

function upToDateRules(text: string): string[] {
  return sentencesOf(text).filter(
    (sentence) => asksToMergeTheBase(sentence) || asksToBeUpToDate(sentence),
  );
}

test("open-pull-request no longer asks a branch to be up to date with main, which main's ruleset does not require: outside code blocks, no sentence that speaks of a branch behind, lagging, out of date or up to date merges main or the base into it or brings it up to date, and none says a branch must or may only merge up to date, unless a negation stands right before", () => {
  expect(upToDateRules(read(openPullRequest))).toEqual([]);
});

const upToDateSentences: [sentence: string, refused: boolean][] = [
  [
    "Before you open it, bring the branch up to date: merge `main` into it whenever GitHub reports it behind.",
    true,
  ],
  [
    "The parent's merge commit leaves the branch behind `main` even though the diff shows only the branch's own commits, and `main` merges only a branch that is up to date with it.",
    true,
  ],
  [
    "Where babysit reports a stale base and stops, merge the base branch in instead when GitHub reports the branch `behind` it and the merge has no conflict.",
    true,
  ],
  ["Keep the branch up to date by merging main every morning.", true],
  ["Keep the branch up-to-date: merge main into it.", true],
  ["Bring the branch up-to-date before you open it.", true],
  ["When the branch lags main, merge main into it.", true],
  ["If the branch is out of date, merging the base is not optional.", true],
  ["If the branch is behind `main`, merge `main` into it; this step is not optional.", true],
  ["A pull request must be up to date with `main` before it merges.", true],
  ["Never merge `main` into a branch only because it is behind.", false],
  [
    "Where babysit reports a stale base and stops, a branch GitHub reports only `behind` its base needs nothing: main's ruleset does not require branches to be up to date, so it merges as it is, and main's own CI on the push of the merge is the check of the combination.",
    false,
  ],
  [
    "Once the pull request it builds on has merged, target `main`, and do not merge `main` into the branch for that alone: main's ruleset does not require a branch to be up to date.",
    false,
  ],
  [
    "Where babysit reports a stale base and stops, a branch GitHub reports only `behind` its base needs nothing.",
    false,
  ],
  ["Merge `main` in only when GitHub reports a conflict with it.", false],
  [
    "Merge `main` in only when a required check's failure asks for it, such as `newest-releases` failing on a pin behind.",
    false,
  ],
];

test.for(upToDateSentences)("the up-to-date rule, on %s, refuses it: %s", ([sentence, refused]) => {
  expect(upToDateRules(sentence).length > 0).toBe(refused);
});

test("open-pull-request holds the owner's rules for verifying, receipts, review rounds, opening, the body, reflect, the merge status and the watch, in the part each applies to", () => {
  const parts = partsOf(read(openPullRequest));
  const missing = ownersRules.flatMap(({ part, names }) =>
    names
      .filter((name) => !(parts.get(part) ?? "").includes(name))
      .map((name) => `${part}: ${name}`),
  );

  expect(missing).toEqual([]);
});

test(
  "open-pull-request asks for the video line where step 3 runs an app skill's drive, and names it among the lines of ## Verification in step 7",
  { tags: ["rule:agents-skills-open-pull-request"] },
  () => {
    const parts = partsOf(read(openPullRequest));

    for (const part of ["3. Verification skills", "7. Open it"]) {
      expect(parts.get(part)).toContain("`videoLine` in `scripts/pull-request-text.ts`");
    }
  },
);

test(
  "open-pull-request asks in step 7 for the Specification section after What changed, which pstack's playbook does not name",
  { tags: ["rule:pull-request-text-one-minute"] },
  () => {
    expect(partsOf(read(openPullRequest)).get("7. Open it")).toContain(
      "The body also has a `## Specification` section after `## What changed`, which the playbook does not name.",
    );
  },
);

test(
  "open-pull-request names in step 7 the list of hard words the text check asks the body to explain",
  { tags: ["rule:pull-request-jargon-glossed"] },
  () => {
    expect(partsOf(read(openPullRequest)).get("7. Open it")).toContain(
      "names each word of `jargon` in `scripts/pull-request-jargon.ts` that the body uses with no plain explanation",
    );
  },
);

test(
  "open-pull-request says in step 7 that the text check refuses a body that links a video it does not show, or holds one, without the marker line",
  { tags: ["rule:pull-request-text-one-minute"] },
  () => {
    expect(partsOf(read(openPullRequest)).get("7. Open it")).toContain(
      "The text check below refuses a body whose Video line links a video that the body does not show, or that holds such a block, without the marker line.",
    );
  },
);

test(
  "open-pull-request names in step 7 the markers and the line the text check takes for the images of a changed part",
  { tags: ["rule:pull-request-body-shows-images"] },
  () => {
    const step = partsOf(read(openPullRequest)).get("7. Open it");

    for (const name of ["imagesStart", "imagesEnd", "noImagesLine"]) {
      expect(step).toContain(`\`${name}\``);
    }
  },
);

test(
  "open-pull-request asks in step 7 for the body's Video line to be edited in the turn that pushes a video to the docs repository, keeping the marker and the attached blocks, which the workflow that tells the owner's bot of the edit names",
  { tags: ["rule:evidence-video-pull-request-event"] },
  () => {
    const step = partsOf(read(openPullRequest)).get("7. Open it") ?? "";

    for (const text of [
      "`notes/evidence/pr-<N>/`",
      "edit the pull request's body",
      "`<!-- evidence-video -->` marker",
      "`<!-- evidence-video:… -->` block",
      "`.github/workflows/evidence-video-pr.yml`",
    ]) {
      expect(step).toContain(text);
    }
  },
);

test(
  "open-pull-request has step 7 upload a video on TanStack Source to the docs repository, show it with a video tag, and change the body with src",
  { tags: ["rule:pull-request-text-one-minute"] },
  () => {
    const step = partsOf(read(openPullRequest)).get("7. Open it") ?? "";

    for (const text of [
      "`src asset push <files> -R <owner>/<docs repository> --to evidence/pr-<N>/<skill>`",
      '`<video src="<asset address>" controls></video>`',
      "`src pr edit <N> -F <body>`",
    ]) {
      expect(step).toContain(text);
    }
  },
);

test(
  "open-pull-request starts no unindented line of a bash block of step 1 with vp run verify",
  { tags: ["rule:agents-skills-open-pull-request"] },
  () => {
    const step = partsOf(read(openPullRequest)).get("1. Verify") ?? "";
    const commands = [...step.matchAll(/```bash\n([\s\S]*?)```/g)].flatMap(([, block]) =>
      block.split("\n"),
    );

    expect(commands).toContain("vp check --deny-warnings");
    expect(commands.filter((command) => command.startsWith("vp run verify"))).toEqual([]);
  },
);

const chartScript = /\bscripts\/(?:[\w.-]+\/)*[\w.-]*chart[\w.-]*\.ts\b/g;

function projectSkillDocuments(): { path: string; text: string }[] {
  const outside = new Set(outsideSkills().map(({ name }) => name));
  return readdirSync(join(repositoryRoot, sharedSkills), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !outside.has(entry.name))
    .flatMap(({ name }) => skillDocuments(join(repositoryRoot, sharedSkills, name)));
}

test(
  "no skill but open-pull-request names a script that charts a model, so its Statechart step is the one place that says how",
  { tags: ["rule:model-chart-drawn-pstack"] },
  () => {
    const documents = projectSkillDocuments();
    const named = documents
      .filter(({ path }) => path !== openPullRequest)
      .flatMap(({ path, text }) =>
        [...new Set(text.match(chartScript))].map(
          (script) =>
            `${path} names ${script}. Say only that pstack's statechart skill reads the result, and leave how a model is charted to the Statechart step of ${openPullRequest}.`,
        ),
      );

    expect(documents.map(({ path }) => path)).toContain(openPullRequest);
    expect(read(openPullRequest).match(chartScript)).not.toBeNull();
    expect(named).toEqual([]);
  },
);

test(
  "open-pull-request runs the bot review replies check each time a task on the pull request ends and at each poll of its watch",
  { tags: ["rule:bot-review-thread-reply"] },
  () => {
    const parts = partsOf(read(openPullRequest));

    for (const part of ["Merge status", "What this skill does not cover"]) {
      expect(parts.get(part)).toContain(
        "run `node scripts/check-bot-review-replies.ts <pull request>`",
      );
    }
    expect(parts.get("Merge status")).toContain(
      "While it exits with any status but 0, report the pull request as not ready to merge",
    );
  },
);

test(
  "open-pull-request runs the duplicate title check before create and again once the pull request is open",
  { tags: ["rule:pull-request-title-one-open", "rule:pull-request-files-one-open"] },
  () => {
    const parts = partsOf(read(openPullRequest));

    expect(parts.get("7. Open it")).toContain(
      "run `node scripts/check-duplicate-pull-request-title.ts --title <title>`",
    );
    expect(parts.get("7. Open it")).toContain(
      "never close an open pull request to open a replacement with the same title, a near-identical one, or nearly the same changed files",
    );
    for (const part of ["Merge status", "What this skill does not cover"]) {
      expect(parts.get(part)).toContain(
        "run `node scripts/check-duplicate-pull-request-title.ts --title <title> --except <pull request>`",
      );
    }
    expect(parts.get("Merge status")).toContain("nearly the same changed files");
  },
);
