import { ghApiJson, ghApiText } from "#/scripts/github-api.ts";
import { receiptsFreshWorkflow, runIdsOf } from "#/scripts/receipts-fresh.ts";

const usage = "usage: rerun-receipts-fresh.ts <branch>";

function main(args: readonly string[]): number {
  const [branch, ...extra] = args;
  if (branch === undefined || branch === "" || extra.length > 0) {
    console.error(usage);
    return 2;
  }
  try {
    const [run] = runIdsOf(
      ghApiJson(`repos/{owner}/{repo}/actions/workflows/${receiptsFreshWorkflow}/runs`, {
        flags: [
          "-X",
          "GET",
          "-f",
          `branch=${branch}`,
          "-f",
          "event=pull_request",
          "-f",
          "status=failure",
          "-f",
          "per_page=1",
        ],
      }),
    );
    if (run === undefined) {
      console.log(`No failed ${receiptsFreshWorkflow} run of ${branch} to run again.`);
      return 0;
    }
    try {
      ghApiText(`repos/{owner}/{repo}/actions/runs/${run}/rerun-failed-jobs`, {
        flags: ["-X", "POST"],
      });
    } catch (error) {
      console.log(
        `The failed jobs of ${receiptsFreshWorkflow} run ${run} cannot be run again, so run them again by hand: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 0;
    }
    console.log(`Ran the failed jobs of ${receiptsFreshWorkflow} run ${run} again.`);
    return 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

process.exitCode = main(process.argv.slice(2));
