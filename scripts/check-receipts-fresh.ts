import { parseArgs } from "node:util";
import { gitRun } from "#/scripts/git.ts";
import { ghApiJson, ghApiText } from "#/scripts/github-api.ts";
import {
  owedOf,
  problemOf,
  receiptsInLog,
  receiptsJobIdOf,
  mayHoldReceipts,
  runIdsOf,
  skillChecksWorkflow,
  stillOwed,
} from "#/scripts/receipts-fresh.ts";
import { coverageOf, withTrees } from "#/scripts/skill-coverage.ts";
import { receiptLineOf, type Receipt } from "#/scripts/skill-receipt.ts";

const usage =
  "usage: check-receipts-fresh.ts --base <commit> --head <commit> --branch <name> [--print]";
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

function owedAt(base: string, head: string) {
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

function stillOwedAfterReading(branch: string, owed: Receipt[]) {
  const seen = new Set<number>();
  const unreadable: string[] = [];
  let left = owed;
  for (const listRuns of [
    () => runsOf([`branch=${branch}`]),
    () => runsOf(["event=workflow_dispatch"]),
  ]) {
    for (const run of left.length === 0 ? [] : listRuns()) {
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

function main(): number {
  const { values } = parseArgs({
    strict: false,
    options: {
      base: { type: "string" },
      head: { type: "string" },
      branch: { type: "string" },
      print: { type: "boolean" },
    },
  });
  const { base, head, branch } = values;
  const print = values.print === true;
  if (typeof base !== "string" || typeof head !== "string" || typeof branch !== "string") {
    console.error(usage);
    return 2;
  }
  try {
    const owed = owedAt(base, head);
    if (owed.length === 0) {
      const noneOwed = "No check skill's covered tree changed, so no receipt is owed.";
      if (print) console.error(noneOwed);
      else console.log(noneOwed);
      return 0;
    }
    const { left, unreadable } = stillOwedAfterReading(branch, owed);
    for (const line of unreadable) console.error(line);
    for (const receipt of left) console.error(problemOf(receipt, branch, unreadable.length));
    if (left.length > 0) return 1;
    if (print) console.log(receiptLineOf(owed));
    return 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

process.exitCode = main();
