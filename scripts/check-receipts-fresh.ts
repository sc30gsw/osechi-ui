import { parseArgs } from "node:util";
import { gitRun } from "#/scripts/git.ts";
import { ghApiJson, ghApiText } from "#/scripts/github-api.ts";
import {
  owedOf,
  problemOf,
  receiptsInLog,
  receiptsJobIdOf,
  runIdsOf,
  skillChecksWorkflow,
  stillOwed,
} from "#/scripts/receipts-fresh.ts";
import { coverageOf, withTrees } from "#/scripts/skill-coverage.ts";

const usage = "usage: check-receipts-fresh.ts --base <commit> --head <commit> --branch <name>";
const runsToRead = 30;

function receiptsOfRun(run: number) {
  const jobs = ghApiJson(`repos/{owner}/{repo}/actions/runs/${run}/jobs`, [
    "-X",
    "GET",
    "-f",
    "per_page=100",
  ]);
  const job = receiptsJobIdOf(jobs);
  return job === undefined
    ? []
    : receiptsInLog(ghApiText(`repos/{owner}/{repo}/actions/jobs/${job}/logs`));
}

function main(): number {
  const { values } = parseArgs({
    strict: false,
    options: { base: { type: "string" }, head: { type: "string" }, branch: { type: "string" } },
  });
  const { base, head, branch } = values;
  if (typeof base !== "string" || typeof head !== "string" || typeof branch !== "string") {
    console.error(usage);
    return 2;
  }
  try {
    const mergeBase = gitRun(["merge-base", base, head]);
    if (mergeBase.status !== 0)
      throw new Error(`git cannot find the merge-base of ${base} and ${head}.`);
    const from = mergeBase.stdout.trim();
    let owed = owedOf(
      withTrees(from, head, (fromTree, headTree) =>
        coverageOf({ commit: from, tree: fromTree }, { commit: head, tree: headTree }),
      ),
    );
    if (owed.length === 0) {
      console.log("No check skill's covered tree changed, so no receipt is owed.");
      return 0;
    }
    const runs = runIdsOf(
      ghApiJson(`repos/{owner}/{repo}/actions/workflows/${skillChecksWorkflow}/runs`, [
        "-X",
        "GET",
        "-f",
        `branch=${branch}`,
        "-f",
        `per_page=${runsToRead}`,
      ]),
    );
    for (const run of runs) {
      if (owed.length === 0) break;
      const found = receiptsOfRun(run);
      owed = stillOwed(owed, found);
    }
    for (const receipt of owed) console.error(problemOf(receipt, branch));
    return owed.length === 0 ? 0 : 1;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

process.exitCode = main();
