import { spawnSync } from "node:child_process";
import { describeThread, parseReviewComments, readThreads } from "#/scripts/bot-review-replies.ts";

const usage = "usage: check-bot-review-replies.ts <pull request number>";

function pagesOf(pullRequest: string): unknown {
  const endpoint = `repos/{owner}/{repo}/pulls/${pullRequest}/comments`;
  const run = spawnSync("gh", ["api", "--paginate", "--slurp", endpoint], {
    encoding: "utf8",
    maxBuffer: 1 << 28,
  });
  if (run.error !== undefined || run.status !== 0) {
    throw new Error(`gh api ${endpoint} failed: ${run.error?.message ?? run.stderr.trim()}`);
  }
  return JSON.parse(run.stdout);
}

function main(args: readonly string[]): number {
  const [pullRequest, ...extra] = args;
  if (pullRequest === undefined || extra.length > 0 || !/^[1-9]\d*$/.test(pullRequest)) {
    console.error(usage);
    return 2;
  }
  try {
    const pages = pagesOf(pullRequest);
    const { handled, unhandled } = readThreads(
      parseReviewComments(Array.isArray(pages) ? pages.flat() : pages),
    );
    if (unhandled.length > 0) {
      console.error(
        `${unhandled.length} bot review ${unhandled.length === 1 ? "thread has" : "threads have"} no answer after its latest finding: no reply by an account that is not a bot and no "Resolved" reply by the bot. Each line names the thread's id and its latest finding. Fix each or reply with the reason, then run this again.`,
      );
      for (const thread of unhandled) console.error(describeThread(thread));
      return 1;
    }
    console.log(`${handled} bot review ${handled === 1 ? "thread is" : "threads are"} handled.`);
    return 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

process.exitCode = main(process.argv.slice(2));
