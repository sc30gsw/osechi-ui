import { ghApiJson, ghApiText } from "#/scripts/github-api.ts";
import { receiptsFreshWorkflow, runsIn } from "#/scripts/receipts-fresh.ts";

const usage = "usage: rerun-receipts-fresh.ts <branch>";
const waits = 36;
const waitMilliseconds = 5000;

function latestRun(branch: string) {
  const [run] = runsIn(
    ghApiJson(`repos/{owner}/{repo}/actions/workflows/${receiptsFreshWorkflow}/runs`, {
      flags: [
        "-X",
        "GET",
        "-f",
        `branch=${branch}`,
        "-f",
        "event=pull_request",
        "-f",
        "per_page=1",
      ],
    }),
  );
  return run;
}

function latestEndedRun(branch: string): number | undefined {
  for (let wait = 0; wait < waits; wait += 1) {
    const run = latestRun(branch);
    if (run === undefined || run.status === "completed") return run?.id;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, waitMilliseconds);
  }
  return latestRun(branch)?.id;
}

function main(args: readonly string[]): number {
  const [branch, ...extra] = args;
  if (branch === undefined || branch === "" || extra.length > 0) {
    console.error(usage);
    return 2;
  }
  try {
    const run = latestEndedRun(branch);
    if (run === undefined) {
      console.log(`No ${receiptsFreshWorkflow} run of ${branch} to run again.`);
      return 0;
    }
    try {
      ghApiText(`repos/{owner}/{repo}/actions/runs/${run}/rerun`, {
        flags: ["-X", "POST"],
      });
    } catch (error) {
      console.log(
        `::warning::${receiptsFreshWorkflow} run ${run} cannot be run again, so run it again by hand: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 0;
    }
    console.log(`Ran ${receiptsFreshWorkflow} run ${run} again.`);
    return 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

process.exitCode = main(process.argv.slice(2));
