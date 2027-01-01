import { spawnSync } from "node:child_process";
import { chmodSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import {
  type CheckRun,
  type OwningPullRequest,
  type PullRequest,
  type SourceCopy,
  describeStatus,
  parseCheckRuns,
  parseOwners,
  parsePullRequest,
  statusOf,
} from "#/scripts/pull-request-status.ts";
import { git } from "#/scripts/git.ts";
import { keep } from "#/scripts/pull-request-check/kept.ts";
import type { PullRequestRecord } from "#/scripts/pull-request-check/record.ts";
import { parseRequiredChecks, type RequiredCheck } from "#/scripts/github-api.ts";
import { callsOf } from "#/tests/support/shims.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const check = join(repositoryRoot, "scripts/check-pull-request-status.ts");

function fixture(name: string): unknown {
  return JSON.parse(
    readFileSync(join(repositoryRoot, "tests/fixtures/pull-request-status", name), "utf8"),
  );
}

const required = parseRequiredChecks(fixture("required-checks-rule.json"));
const runsWithVerifyFailed = parseCheckRuns([fixture("check-runs-verify-failed.json")]);
const stackedOnMergedParent = parsePullRequest({
  ...(fixture("stacked-pull-request.json") as object),
  state: "open",
  mergeable_state: "clean",
});
const parentMergedIntoMain = parseOwners(
  fixture("parent-merged-into-main.json"),
  "claude/tabs-change-details",
);
const parentMergedIntoAnotherBranch = parseOwners(
  fixture("parent-merged-into-another-branch.json"),
  "claude/p3-13c-keep-transitions",
);
const mainPull = parsePullRequest({
  number: 233,
  state: "open",
  draft: false,
  merged: false,
  mergeable_state: "clean",
  base: { ref: "main" },
  head: { ref: "claude/p3-13b-transitions", sha: "b6838e9aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" },
});
const passing: CheckRun[] = runsWithVerifyFailed.map((run) => ({ ...run, conclusion: "success" }));

function statusFor(overrides: {
  pull?: PullRequest;
  runs?: CheckRun[];
  owners?: OwningPullRequest[];
  required?: readonly RequiredCheck[];
  recorded?: boolean;
  copy?: SourceCopy;
}) {
  return statusOf({
    pull: overrides.pull ?? mainPull,
    defaultBranch: "main",
    owners: overrides.owners ?? [],
    required: overrides.required ?? required,
    runs: overrides.runs ?? passing,
    recorded: overrides.recorded ?? false,
    copy: overrides.copy ?? { kind: "same" },
  });
}

describe("statusOf", () => {
  test(
    "on #133 as it stood while open, with its base the branch of #130 which had merged, is blocked and gives the command that retargets it to main",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const status = statusFor({ pull: stackedOnMergedParent, owners: parentMergedIntoMain });

      expect(status.verdict).toBe("blocked");
      expect(status.lines).toContain(
        "blocker: Its base `claude/tabs-change-details` is the branch of pull request #130, which merged into `main`, so a merge here lands on `claude/tabs-change-details` and never reaches `main`. Retarget it: gh api -X PATCH repos/{owner}/{repo}/pulls/133 -f base=main",
      );
    },
  );

  test(
    "on #235 as it stood with its base the branch of #234, which merged into #233's branch and not into main, retargets to #233's branch and never to main",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const pull = { ...mainPull, number: 235, baseRef: "claude/p3-13c-keep-transitions" };
      const lines = statusFor({ pull, owners: parentMergedIntoAnotherBranch }).lines.join("\n");

      expect(lines).toContain(
        "Retarget it: gh api -X PATCH repos/{owner}/{repo}/pulls/235 -f base=claude/p3-13b-transitions",
      );
      expect(lines).not.toContain("base=main");
    },
  );

  test(
    "of several pull requests that had a base branch as their head, the latest decides, and one closed without merging is not a parent to wait for",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const pull = { ...mainPull, baseRef: "claude/parent" };
      const merged = { number: 5, state: "merged", baseRef: "main" } as const;
      const open = { number: 9, state: "open", baseRef: "main" } as const;
      const closed = { number: 12, state: "closed", baseRef: "main" } as const;

      expect(statusFor({ pull, owners: [merged, open] }).lines.join("\n")).toContain(
        "Merge #9 first",
      );
      expect(statusFor({ pull, owners: [open, merged] }).lines.join("\n")).toContain(
        "Merge #9 first",
      );
      const closedLines = statusFor({ pull, owners: [merged, closed] }).lines.join("\n");

      expect(closedLines).toContain("closed without merging");
      expect(closedLines).toContain("-f base=main");
    },
  );

  test(
    "a parent closed without merging is retargeted to its own base, so an open grandparent is not skipped",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const pull = { ...mainPull, number: 11, baseRef: "b10" };
      const lines = statusFor({
        pull,
        owners: [{ number: 10, state: "closed", baseRef: "b9" }],
      }).lines.join("\n");

      expect(lines).toContain("-f base=b9");
      expect(lines).not.toContain("base=main");
    },
  );

  test(
    "quotes a base branch name that holds a character the shell reads, in the command it prints",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const lines = statusFor({
        pull: { ...mainPull, baseRef: "b;rm" },
        owners: [{ number: 3, state: "merged", baseRef: "x;touch y" }],
      }).lines.join("\n");

      expect(lines).toContain("-f base='x;touch y'");
    },
  );

  test(
    "reads only the pull requests whose head is the base branch, since GitHub drops a head filter it cannot read and lists every pull request",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const listed = [
        {
          number: 8,
          state: "open",
          merged_at: null,
          base: { ref: "main" },
          head: { ref: "other" },
        },
        {
          number: 7,
          state: "open",
          merged_at: null,
          base: { ref: "main" },
          head: { ref: "wanted" },
        },
      ];

      expect(parseOwners(listed, "wanted").map(({ number }) => number)).toEqual([7]);
    },
  );

  test(
    "skipped and neutral runs of a required check count as passed",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const skipped = passing.map((run) => ({ ...run, conclusion: "skipped" }));
      const neutral = passing.map((run) => ({ ...run, conclusion: "neutral" }));

      expect(statusFor({ runs: skipped }).verdict).toBe("can merge");
      expect(statusFor({ runs: neutral }).verdict).toBe("can merge");
    },
  );

  const noRule = { required: [], recorded: true } as const;
  const rerun = passing.map((run) => ({ ...run, id: run.id + 1_000_000 }));
  const cancelled = rerun.map((run) => ({ ...run, conclusion: "cancelled" }));
  const queued = rerun.map((run) => ({
    ...run,
    id: run.id + 1,
    status: "queued",
    conclusion: null,
  }));
  const running = passing.map((run) => ({ ...run, status: "in_progress", conclusion: null }));

  test.each([
    { case: "the local record alone", runs: [], verdict: "can merge" },
    {
      case: "a red check that passed on its second run",
      runs: [...runsWithVerifyFailed, ...rerun],
      verdict: "can merge",
    },
    { case: "a check that still runs", runs: running, verdict: "can merge" },
    { case: "a red check", runs: runsWithVerifyFailed, verdict: "blocked" },
    {
      case: "a red check whose second run was cancelled and whose third has not ended",
      runs: [...runsWithVerifyFailed, ...cancelled, ...queued],
      verdict: "blocked",
    },
    {
      case: "a cancelled run that a later one replaces",
      runs: [...passing, ...cancelled, ...queued],
      verdict: "can merge",
    },
    { case: "a check whose last run was cancelled", runs: cancelled, verdict: "blocked" },
  ])(
    "without a rule that requires a check, $case gives: $verdict",
    { tags: ["rule:pull-request-status-names-blockers"] },
    ({ runs, verdict }) => {
      const status = statusFor({ ...noRule, runs });

      expect(status.verdict).toBe(verdict);
      expect(status.lines.join("\n")).toContain("has no rule that requires a check");
    },
  );

  test(
    "without a rule that requires a check, a head with no record of the local checks waits",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const status = statusFor({ ...noRule, recorded: false });

      expect(status.verdict).toBe("pending");
      expect(status.lines.join("\n")).toContain("the local checks passed on b6838e9");
    },
  );

  test(
    "a pull request whose base is the branch of an open pull request is blocked until that one merges",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const status = statusFor({
        pull: { ...mainPull, baseRef: "claude/parent" },
        owners: [{ number: 7, state: "open", baseRef: "main" }],
      });

      expect(status.verdict).toBe("blocked");
      expect(status.lines.join("\n")).toContain("Merge #7 first");
    },
  );

  test(
    "on the head of #233, where verify finished with failure and newest-releases passed, is blocked by verify alone",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const status = statusFor({ runs: runsWithVerifyFailed });

      expect(status.verdict).toBe("blocked");
      expect(status.lines.filter((line) => line.startsWith("blocker:"))).toEqual([
        "blocker: Required check `verify` finished failure on b6838e9.",
      ]);
      expect(status.lines).toContain("note: Required check `newest-releases` passed on b6838e9.");
    },
  );

  test(
    "reads the latest run of a check by id, so a passing re-run replaces its failed first run",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const rerun = runsWithVerifyFailed
        .filter((run) => run.name === "verify")
        .map((run) => ({ ...run, id: run.id + 1, conclusion: "success" }));

      expect(statusFor({ runs: [...runsWithVerifyFailed, ...rerun] }).verdict).toBe("can merge");
      expect(statusFor({ runs: [...rerun, ...runsWithVerifyFailed] }).verdict).toBe("can merge");
    },
  );

  test(
    "a check that has not reported, or has not completed, on the head is pending and the verdict is not a verdict",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const missing = statusFor({ runs: passing.filter((run) => run.name !== "verify") });
      const running = statusFor({
        runs: passing.map((run) =>
          run.name === "verify" ? { ...run, status: "in_progress", conclusion: null } : run,
        ),
      });

      expect(missing.verdict).toBe("pending");
      expect(missing.lines).toContain(
        "pending: Required check `verify` has not reported on b6838e9.",
      );
      expect(running.verdict).toBe("pending");
      expect(describeStatus(running)).toContain("PENDING on b6838e9: this is not a verdict");
    },
  );

  test(
    "a check from another app than the rule's does not stand for a required check",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const impostor = passing.map((run) => ({ ...run, appId: 1 }));

      expect(statusFor({ runs: impostor }).verdict).toBe("pending");
    },
  );

  test(
    "a conflict blocks and a branch only behind its base needs nothing",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      expect(statusFor({ pull: { ...mainPull, mergeableState: "dirty" } }).verdict).toBe("blocked");
      const behind = statusFor({ pull: { ...mainPull, mergeableState: "behind" } });

      expect(behind.verdict).toBe("can merge");
      expect(behind.lines.join("\n")).toContain("needs nothing");
      expect(statusFor({ pull: { ...mainPull, mergeableState: "unknown" } }).verdict).toBe(
        "pending",
      );
    },
  );

  test(
    "a failed newest-releases says to merge the base in once its pin's pull request landed",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const failed = passing.map((run) =>
        run.name === "newest-releases" ? { ...run, conclusion: "failure" } : run,
      );

      expect(statusFor({ runs: failed }).lines.join("\n")).toContain(
        "merge the base branch into this one",
      );
    },
  );

  test(
    "a draft, a closed and a merged pull request are blocked, and a merged one is not asked about conflicts",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      expect(statusFor({ pull: { ...mainPull, draft: true } }).lines).toContain(
        "blocker: It is a draft.",
      );
      const merged = parsePullRequest({
        ...(fixture("stacked-pull-request.json") as object),
        merged: true,
      });

      expect(statusFor({ pull: merged }).lines).toContain("blocker: It is merged.");
      expect(statusFor({ pull: merged }).lines.join("\n")).not.toContain("conflicts");
    },
  );

  test(
    "a clean pull request on main with every required check passed can merge, naming the head",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const status = statusFor({});

      expect(status.verdict).toBe("can merge");
      expect(describeStatus(status).split("\n").at(-1)).toBe("CAN MERGE on b6838e9.");
    },
  );
});

describe("the copy on TanStack Source", () => {
  const pull = { ...mainPull, headSha: "9385db16bc107921fbe30232b3e56833395398f9" };
  const older = "7b46cdde08f5a17dd1fe70fe2760b76b0c47d95c";

  test(
    "of #901, which still held an older commit after a push to GitHub, leaves only GitHub to merge on",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const status = statusFor({ pull, copy: { kind: "behind", headSha: older } });

      expect(status.lines).toContain(
        "note: TanStack Source still holds 7b46cdd, which is older than 9385db1, so it refuses the merge.",
      );
      expect(describeStatus(status).split("\n").at(-1)).toBe(
        "CAN MERGE on 9385db1, but only on GitHub.",
      );
    },
  );

  test(
    "that holds a commit GitHub does not have yet is pending, so that nobody merges without it",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const status = statusFor({ pull, copy: { kind: "apart", headSha: older } });

      expect(status.verdict).toBe("pending");
      expect(status.lines.join("\n")).toContain("which 9385db1 on GitHub does not contain");
    },
  );

  test(
    "never hides a conflict, and is not asked about a merged pull request",
    { tags: ["rule:pull-request-status-names-blockers"] },
    () => {
      const copy = { kind: "absent" } as const;
      const merged = { ...pull, state: "merged" } as const;

      expect(statusFor({ pull: { ...pull, mergeableState: "dirty" }, copy }).verdict).toBe(
        "blocked",
      );
      expect(statusFor({ pull: merged, copy }).lines.join("\n")).not.toContain("TanStack Source");
    },
  );
});

const ghStandIn = (answers: string, log: string) => `#!${process.execPath}
const { appendFileSync, readFileSync } = require("node:fs");
const endpoint = process.argv.slice(2).join(" ");
appendFileSync(${JSON.stringify(log)}, endpoint + "\\n");
const answers = JSON.parse(readFileSync(${JSON.stringify(answers)}, "utf8"));
const answer = answers[endpoint.replace(/^api /, "")];
if (answer === undefined) {
  process.stderr.write("HTTP 404: Not Found " + endpoint);
  process.exit(1);
}
process.stdout.write(JSON.stringify(answer));
`;

type SourceStandIn = {
  head: string | undefined;
  record?: PullRequestRecord;
  kept?: PullRequestRecord;
};

const srcStandIn = ({ head, record }: SourceStandIn) => `#!${process.execPath}
const asked = process.argv.slice(2).join(" ");
const answered = (value) => { process.stdout.write(JSON.stringify(value)); process.exit(0); };
if (asked.startsWith("ci runs --workflow pull-request --branch claude/p3-13b-transitions"))
  answered({ items: ${JSON.stringify(record === undefined ? [] : [{ id: "run", headSha: pullOnMain.head.sha, status: "completed" }])} });
if (asked.startsWith("ci view run"))
  answered({ inputs: { record: ${JSON.stringify(JSON.stringify(record ?? {}))} } });
const wanted = "pr list -R owner/repo --head claude/p3-13b-transitions --json headRefOid";
if (!asked.startsWith(wanted)) process.exit(1);
${head === undefined ? "process.exit(1);" : `process.stdout.write(${JSON.stringify(head)});`}
`;

async function checked(
  answers: Record<string, unknown>,
  args = ["233"],
  source: SourceStandIn = { head: pullOnMain.head.sha },
) {
  return inTemporaryTree({ answers: JSON.stringify(answers), "bin/.keep": "" }, (root) => {
    const gh = join(root, "bin/gh");
    writeFileSync(gh, ghStandIn(join(root, "answers"), `${gh}.calls`));
    chmodSync(gh, 0o755);
    const src = join(root, "bin/src");
    writeFileSync(src, srcStandIn(source));
    chmodSync(src, 0o755);
    git(["init", "--quiet"], { cwd: root });
    git(["remote", "add", "source", "https://source.example/@owner/repo.git"], { cwd: root });
    if (source.kept !== undefined) keep(root, source.kept);
    const env = { ...process.env, PATH: `${join(root, "bin")}:${process.env.PATH}` };
    return {
      ...spawnSync(process.execPath, [check, ...args], { cwd: root, encoding: "utf8", env }),
      calls: callsOf(gh),
    };
  });
}

const pullOnMain = {
  number: 233,
  state: "open",
  draft: false,
  merged: false,
  mergeable_state: "clean",
  base: { ref: "main" },
  head: { ref: "claude/p3-13b-transitions", sha: "b6838e9aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" },
};

const api = {
  pull: "repos/{owner}/{repo}/pulls/233",
  repository: "repos/{owner}/{repo}",
  rules: "repos/{owner}/{repo}/rules/branches/main",
  runs: "--paginate --slurp repos/{owner}/{repo}/commits/b6838e9aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?filter=all&per_page=100",
};

function answersFor(runs: unknown): Record<string, unknown> {
  return {
    [api.pull]: pullOnMain,
    [api.repository]: { default_branch: "main" },
    [api.rules]: fixture("required-checks-rule.json"),
    [api.runs]: [runs],
  };
}

function passedAnswers(): Record<string, unknown> {
  return answersFor({
    check_runs: parseCheckRuns([fixture("check-runs-verify-failed.json")]).map((entry) => ({
      id: entry.id,
      name: entry.name,
      status: "completed",
      conclusion: "success",
      app: { id: entry.appId },
    })),
  });
}

describe("the pull request status check", () => {
  test(
    "exits 1 on the head of #233 whose verify failed, printing the blocker and the head",
    { tags: ["rule:pull-request-status-names-blockers"] },
    async () => {
      const run = await checked(answersFor(fixture("check-runs-verify-failed.json")));

      expect(run.status).toBe(1);
      expect(run.stderr).toContain("blocker: Required check `verify` finished failure on b6838e9.");
      expect(run.stderr).toContain("BLOCKED on b6838e9.");
      expect(run.calls).toEqual([
        `api ${api.pull}`,
        `api ${api.repository}`,
        `api ${api.rules}`,
        `api ${api.runs}`,
      ]);
    },
  );

  test(
    "exits 0 and prints the verdict once both required checks passed on the head",
    { tags: ["rule:pull-request-status-names-blockers"] },
    async () => {
      const run = await checked(passedAnswers());

      expect(run.status).toBe(0);
      expect(run.stdout).toContain("CAN MERGE on b6838e9.");
    },
  );

  const record = {
    head: pullOnMain.head.sha,
    base: "main",
    branchedAt: "a".repeat(40),
    checks: [],
    redOnBase: [],
  };

  test.each([
    { case: "the record of the run on TanStack Source", source: { record }, exit: 0 },
    { case: "the record of this checkout", source: { kept: record }, exit: 0 },
    {
      case: "a record against another base",
      source: { record: { ...record, base: "x" } },
      exit: 1,
    },
    { case: "no record", source: {}, exit: 1 },
  ])(
    "without a rule, $case makes it exit $exit",
    { tags: ["rule:pull-request-status-names-blockers"] },
    async ({ source, exit }) => {
      const run = await checked({ ...passedAnswers(), [api.rules]: [] }, ["233"], {
        head: pullOnMain.head.sha,
        ...source,
      });

      expect(run.status).toBe(exit);
      expect(run.stdout + run.stderr).toContain("has no rule that requires a check");
    },
  );

  const older = "7b46cdde08f5a17dd1fe70fe2760b76b0c47d95c";
  const compared = `repos/{owner}/{repo}/compare/${older}...${pullOnMain.head.sha}`;

  test.each([
    { case: "holds an older commit", source: { head: older }, says: "which is older than" },
    { case: "has no copy", source: { head: "" }, says: "has no open pull request" },
  ])(
    "exits 0 and sends the merge to GitHub when TanStack Source $case",
    { tags: ["rule:pull-request-status-names-blockers"] },
    async ({ source, says }) => {
      const answers = { ...passedAnswers(), [compared]: { status: "ahead" } };
      const run = await checked(answers, ["233"], source);

      expect(run.status).toBe(0);
      expect(run.stdout).toContain(says);
      expect(run.stdout).toContain("CAN MERGE on b6838e9, but only on GitHub.");
    },
  );

  test(
    "exits 2 when TanStack Source cannot be read, so that no commit it holds is left out unseen",
    { tags: ["rule:pull-request-status-names-blockers"] },
    async () => {
      const run = await checked(passedAnswers(), ["233"], { head: undefined });

      expect(run.status).toBe(2);
      expect(run.stderr).toContain("src pr list ended with 1");
    },
  );

  test.each([
    { case: "is ahead of GitHub", answer: { [compared]: { status: "behind" } } },
    { case: "holds a commit GitHub does not know", answer: {} },
  ])(
    "exits 1 and waits when TanStack Source $case",
    { tags: ["rule:pull-request-status-names-blockers"] },
    async ({ answer }) => {
      const run = await checked({ ...passedAnswers(), ...answer }, ["233"], { head: older });

      expect(run.status).toBe(1);
      expect(run.stderr).toContain("PENDING on b6838e9");
    },
  );

  test(
    "reads the owners of a base branch that is not the default one",
    { tags: ["rule:pull-request-status-names-blockers"] },
    async () => {
      const answers = answersFor(fixture("check-runs-verify-failed.json"));
      answers[api.pull] = { ...pullOnMain, base: { ref: "claude/parent" } };
      answers["repos/{owner}/{repo}/pulls?head={owner}%3Aclaude%2Fparent&state=all"] = [
        {
          number: 7,
          state: "closed",
          merged_at: "2026-12-06T00:39:33Z",
          base: { ref: "main" },
          head: { ref: "claude/parent" },
        },
      ];
      const run = await checked(answers);

      expect(run.status).toBe(1);
      expect(run.stderr).toContain("is the branch of pull request #7, which merged into `main`");
    },
  );

  test(
    "reads the owners of a base branch whose name starts with a word gh would take for a placeholder",
    { tags: ["rule:pull-request-status-names-blockers"] },
    async () => {
      const answers = answersFor(fixture("check-runs-verify-failed.json"));
      answers[api.pull] = { ...pullOnMain, base: { ref: "repo-cleanup" } };
      answers["repos/{owner}/{repo}/pulls?head={owner}%3Arepo-cleanup&state=all"] = [
        {
          number: 7,
          state: "closed",
          merged_at: "2026-12-06T00:39:33Z",
          base: { ref: "main" },
          head: { ref: "repo-cleanup" },
        },
      ];
      const run = await checked(answers);

      expect(run.stderr).toContain("is the branch of pull request #7");
    },
  );

  test.each([
    { case: "no pull request", args: [] },
    { case: "a word", args: ["abc"] },
    { case: "two arguments", args: ["1", "2"] },
  ])(
    "exits 2 with the usage for $case",
    { tags: ["rule:pull-request-status-names-blockers"] },
    async ({ args }) => {
      const run = await checked({}, args);

      expect(run.status).toBe(2);
      expect(run.stderr).toContain("usage: check-pull-request-status.ts <pull request number>");
    },
  );

  test(
    "exits 2 when gh cannot read an endpoint",
    { tags: ["rule:pull-request-status-names-blockers"] },
    async () => {
      const run = await checked({});

      expect(run.status).toBe(2);
      expect(run.stderr).toContain("failed");
    },
  );
});
