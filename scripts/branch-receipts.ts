import { git, gitRun } from "#/scripts/git.ts";
import { ghApiJson, ghApiLog } from "#/scripts/github-api.ts";
import {
  askForSkillChecks,
  endedReceiptsJobOf,
  failuresInLog,
  mayHoldReceipts,
  owedOf,
  receiptsInLog,
  runIdsOf,
  skillChecksWorkflow,
  stillOwed,
  type Failure,
  type Judgement,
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

function runsOf(filter: string): number[] {
  const found: number[] = [];
  for (let page = 1; page <= pagesToRead; page += 1) {
    const answer = ghApiJson(`repos/{owner}/{repo}/actions/workflows/${skillChecksWorkflow}/runs`, {
      flags: ["-X", "GET", "-f", filter, "-f", `per_page=${pageSize}`, "-f", `page=${page}`],
    });
    found.push(...runIdsOf(answer, mayHoldReceipts));
    if (runIdsOf(answer).length < pageSize) break;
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

function stillOwedAfterReading(owed: readonly Receipt[], filters: readonly string[]): Judgement {
  const seen = new Set<number>();
  const unreadable: string[] = [];
  const running: number[] = [];
  const failures: Failure[] = [];
  let left = owed;
  for (const filter of filters) {
    for (const run of left.length === 0 ? [] : runsOf(filter)) {
      if (left.length === 0) break;
      if (seen.has(run)) continue;
      seen.add(run);
      const read = receiptsOfRun(run);
      if (read.unreadable !== undefined) unreadable.push(read.unreadable);
      if (read.running === true && filter !== runsStartedByHand) running.push(run);
      failures.push(...read.failures.map((failure) => ({ ...failure, run })));
      left = stillOwed(left, read.receipts);
    }
  }
  const failed = left.flatMap(
    ({ skill, digest }) =>
      failures.find((each) => each.skill === skill && each.digest === digest) ?? [],
  );
  return { left, failed, running, unreadable };
}

export function unprinted(owed: readonly Receipt[], branch: string) {
  return stillOwedAfterReading(owed, [runsOfBranch(branch), runsStartedByHand]);
}

export function passedOn(branch: string, base: string): string[] {
  try {
    const owed = owedAt(base, "HEAD");
    const { left, unreadable } = stillOwedAfterReading(owed, [runsOfBranch(branch)]);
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
