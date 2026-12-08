import { spawnSync } from "node:child_process";
import {
  duplicateTitleProblems,
  type PullRequestTitle,
} from "#/scripts/duplicate-pull-request-title.ts";

const usage =
  "usage: check-duplicate-pull-request-title.ts --title <title> [--except <pull request number>]";

function parseArgs(args: readonly string[]): { title: string; except?: number } | string {
  let title: string | undefined;
  let except: number | undefined;
  for (let index = 0; index < args.length; index += 1) {
    const flag = args[index];
    const value = args[index + 1];
    if (flag === "--title" && value !== undefined) {
      title = value;
      index += 1;
      continue;
    }
    if (flag === "--except" && value !== undefined && /^[1-9]\d*$/.test(value)) {
      except = Number(value);
      index += 1;
      continue;
    }
    return usage;
  }
  if (title === undefined || title.trim() === "") return usage;
  return except === undefined ? { title } : { title, except };
}

function stateOf(value: unknown): PullRequestTitle["state"] | undefined {
  if (typeof value !== "string") return undefined;
  const state = value.toLowerCase();
  if (state === "open") return "open";
  if (state === "closed" || state === "merged") return "closed";
  return undefined;
}

function listPullRequests(): PullRequestTitle[] {
  const run = spawnSync(
    "gh",
    ["pr", "list", "--state", "all", "--limit", "100", "--json", "number,title,state,mergedAt"],
    { encoding: "utf8", maxBuffer: 1 << 20 },
  );
  if (run.error !== undefined || run.status !== 0) {
    throw new Error(`gh pr list failed: ${run.error?.message ?? run.stderr.trim()}`);
  }
  const listed = JSON.parse(run.stdout) as unknown;
  if (!Array.isArray(listed)) throw new Error("gh pr list gave no list of pull requests.");
  return listed.map((entry, index) => {
    const pull = entry as {
      number?: unknown;
      title?: unknown;
      state?: unknown;
      mergedAt?: unknown;
    };
    const state = stateOf(pull.state);
    const mergedAt = pull.mergedAt ?? null;
    if (
      typeof pull.number !== "number" ||
      typeof pull.title !== "string" ||
      state === undefined ||
      (mergedAt !== null && typeof mergedAt !== "string")
    ) {
      throw new Error(`gh pr list entry ${index} is not a pull request title row.`);
    }
    return {
      number: pull.number,
      title: pull.title,
      state,
      mergedAt,
    };
  });
}

function main(args: readonly string[]): number {
  const parsed = parseArgs(args);
  if (typeof parsed === "string") {
    console.error(parsed);
    return 2;
  }
  try {
    const problems = duplicateTitleProblems(parsed.title, listPullRequests(), {
      except: parsed.except,
      includeClosedUnmerged: parsed.except === undefined,
    });
    if (problems.length > 0) {
      for (const problem of problems) console.error(problem);
      return 1;
    }
    console.log("No other non-merged pull request has this title.");
    return 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

process.exitCode = main(process.argv.slice(2));
