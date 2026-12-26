import { gitRun } from "#/scripts/git.ts";
import { ghApiJson, ghApiText } from "#/scripts/github-api.ts";
import {
  mayHoldReceipts,
  owedOf,
  receiptsInLog,
  receiptsJobIdOf,
  runIdsOf,
  skillChecksWorkflow,
  stillOwed,
} from "#/scripts/receipts-fresh.ts";
import { coverageOf, withTrees } from "#/scripts/skill-coverage.ts";
import type { Receipt } from "#/scripts/skill-receipt.ts";

const pageSize = 100;
const pagesToRead = 3;

type Reading = { receipts: Receipt[]; unreadable?: string };

function receiptsOfRun(run: number): Reading {
  try {
    const jobs = ghApiJson(`repos/{owner}/{repo}/actions/runs/${run}/jobs`, {
      flags: ["-X", "GET", "-f", "per_page=100"],
    });
    const job = receiptsJobIdOf(jobs);
    return {
      receipts:
        job === undefined
          ? []
          : receiptsInLog(
              ghApiText(`repos/{owner}/{repo}/actions/jobs/${job}/logs`, {
                flags: ["--allow-escape-sequences"],
              }),
            ),
    };
  } catch (error) {
    return {
      receipts: [],
      unreadable: `Passed over run ${run}: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

function runsOf(filters: readonly string[]): number[] {
  const found: number[] = [];
  for (let page = 1; page <= pagesToRead; page += 1) {
    const answer = ghApiJson(`repos/{owner}/{repo}/actions/workflows/${skillChecksWorkflow}/runs`, {
      flags: [
        "-X",
        "GET",
        ...filters.flatMap((filter) => ["-f", filter]),
        "-f",
        `per_page=${pageSize}`,
        "-f",
        `page=${page}`,
      ],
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

const listsOf = (branch: string) => ({
  branch: () => runsOf([`branch=${branch}`]),
  "started by hand": () => runsOf(["event=workflow_dispatch"]),
});

type RunList = keyof ReturnType<typeof listsOf>;

export function stillOwedAfterReading(
  branch: string,
  owed: readonly Receipt[],
  lists: readonly RunList[] = ["branch", "started by hand"],
): { left: readonly Receipt[]; unreadable: string[] } {
  const seen = new Set<number>();
  const unreadable: string[] = [];
  let left = owed;
  for (const list of lists) {
    for (const run of left.length === 0 ? [] : listsOf(branch)[list]()) {
      if (left.length === 0) break;
      if (seen.has(run)) continue;
      seen.add(run);
      const read = receiptsOfRun(run);
      if (read.unreadable !== undefined) unreadable.push(read.unreadable);
      left = stillOwed(left, read.receipts);
    }
  }
  return { left, unreadable };
}

export function passedOn(branch: string, base: string): string[] {
  try {
    const owed = owedAt(base, "HEAD");
    const { left, unreadable } = stillOwedAfterReading(branch, owed, ["branch"]);
    for (const line of unreadable) console.error(line);
    const passed = owed.filter((receipt) => !left.includes(receipt)).map(({ skill }) => skill);
    if (passed.length > 0) console.error(`Passed at this digest already: ${passed.join(", ")}.`);
    return passed;
  } catch (error) {
    console.error(`Skips no skill: ${error instanceof Error ? error.message : String(error)}`);
    return [];
  }
}
