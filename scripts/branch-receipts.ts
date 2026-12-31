import { git, gitRun } from "#/scripts/git.ts";
import { ghApiJson, ghApiLog } from "#/scripts/github-api.ts";
import {
  askForSkillChecks,
  checksBranch,
  endedReceiptsJobOf,
  failuresInLog,
  mayCheck,
  owedOf,
  receiptsInLog,
  runsIn,
  skillChecksWorkflow,
  stillOwed,
  type Failure,
  type Judgement,
  type Run,
} from "#/scripts/receipts-fresh.ts";
import { coverageOf, withTrees } from "#/scripts/skill-coverage.ts";
import type { Receipt } from "#/scripts/skill-receipt.ts";

const pageSize = 100;
const pagesToRead = 3;

type Reading = {
  receipts: Receipt[];
  failures: Receipt[];
  running?: boolean;
  unreadable?: string;
};

function receiptsOfRun(run: number): Reading {
  try {
    const jobs = ghApiJson(`repos/{owner}/{repo}/actions/runs/${run}/jobs`, {
      flags: ["-X", "GET", "-f", "per_page=100"],
    });
    const job = endedReceiptsJobOf(jobs);
    if (job === undefined || job === "running")
      return { receipts: [], failures: [], running: job === "running" };
    const log = ghApiLog(job.id);
    return { receipts: job.passed ? receiptsInLog(log) : [], failures: failuresInLog(log) };
  } catch (error) {
    return {
      receipts: [],
      failures: [],
      unreadable: `Passed over run ${run}: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

function runsOf(filter: string) {
  const found: Run[] = [];
  for (let page = 1; page <= pagesToRead; page += 1) {
    const answer = ghApiJson(`repos/{owner}/{repo}/actions/workflows/${skillChecksWorkflow}/runs`, {
      flags: ["-X", "GET", "-f", filter, "-f", `per_page=${pageSize}`, "-f", `page=${page}`],
    });
    const listed = runsIn(answer);
    found.push(...listed.filter(({ conclusion }) => conclusion !== "skipped"));
    if (listed.length < pageSize) break;
  }
  return found;
}

export function owedAt(base: string, head: string): Receipt[] {
  const mergeBase = gitRun(["merge-base", base, head]);
  if (mergeBase.status !== 0)
    throw new Error(`git cannot find the merge-base of ${base} and ${head}.`);
  const from = mergeBase.stdout.trim();
  return owedOf(
    withTrees(from, head, (fromTree, headTree) =>
      coverageOf({ commit: from, tree: fromTree }, { commit: head, tree: headTree }),
    ),
  );
}

const runsOfBranch = (branch: string) => `branch=${branch}`;
const runsStartedByHand = "event=workflow_dispatch";

function newestFirst(filters: readonly string[]) {
  const runs = filters.flatMap(runsOf).toSorted((left, right) => right.id - left.id);
  return runs.filter(({ id }, index) => id !== runs[index - 1]?.id);
}

const names = (receipts: readonly Receipt[], { skill, digest }: Receipt) =>
  receipts.some((each) => each.skill === skill && each.digest === digest);

function readingOf(run: Run, branch: string): Reading {
  const read = receiptsOfRun(run.id);
  return checksBranch(run, branch) ? read : { ...read, failures: [], running: false };
}

function judgementOf(
  owed: readonly Receipt[],
  branch: string,
  filters: readonly string[],
): Judgement {
  const unreadable: string[] = [];
  const running: Run[] = [];
  const failed: Failure[] = [];
  const passed: Receipt[] = [];
  let unjudged = owed;
  for (const run of owed.length === 0 ? [] : newestFirst(filters)) {
    const read = readingOf(run, branch);
    if (read.unreadable !== undefined) unreadable.push(read.unreadable);
    if (read.running === true) running.push(run);
    const failures = unjudged.filter((each) => names(read.failures, each));
    failed.push(...failures.map((each) => ({ ...each, run: run.id })));
    passed.push(...unjudged.filter((each) => names(read.receipts, each)));
    unjudged = stillOwed(unjudged, [...read.receipts, ...failures]);
    if (unjudged.length === 0) break;
  }
  return {
    left: stillOwed(owed, passed),
    failed: failed.filter(({ skill }) => !running.some((run) => mayCheck(run, skill))),
    running: running.map(({ id }) => id),
    unreadable,
  };
}

export function unprinted(owed: readonly Receipt[], branch: string) {
  return judgementOf(owed, branch, [runsOfBranch(branch), runsStartedByHand]);
}

export function passedOn(branch: string, base: string): string[] {
  try {
    const owed = owedAt(base, "HEAD");
    const { left, unreadable } = judgementOf(owed, branch, [runsOfBranch(branch)]);
    for (const line of unreadable) console.error(line);
    const passed = owed.filter((receipt) => !left.includes(receipt)).map(({ skill }) => skill);
    if (passed.length > 0) console.error(`Passed at this digest already: ${passed.join(", ")}.`);
    return passed;
  } catch (error) {
    console.error(`Skips no skill: ${error instanceof Error ? error.message : String(error)}`);
    return [];
  }
}

export function unaskedReceiptsNote(branch: string, base: string): string | undefined {
  if (git(["log", "-1", "--format=%B"]).includes(askForSkillChecks)) return undefined;
  try {
    const { left, unreadable } = unprinted(owedAt(base, "HEAD"), branch);
    if (left.length === 0) return undefined;
    return [
      ...unreadable,
      `This commit owes skill receipts for ${left.map(({ skill }) => skill).join(", ")}, no finished run on ${branch} or started by hand printed them, and its message has no ${askForSkillChecks} line. When the reviews are done, end the message of the next commit you push with that line, a merge of main too. Or, once this commit is pushed, run ${skillChecksWorkflow} by hand with those skills as its skills input and the branch as its ref input. Do not amend a reviewed commit, because its review records would no longer count. The checks go on.`,
    ].join("\n");
  } catch (error) {
    return `Which skill receipts this commit owes is unknown: ${error instanceof Error ? error.message : String(error)}`;
  }
}
