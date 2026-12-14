import { spawnSync } from "node:child_process";
import {
  duplicateTitleProblems,
  type PullRequestTitle,
} from "#/scripts/duplicate-pull-request-title.ts";

const usage =
  "usage: check-duplicate-pull-request-title.ts --title <title> [--except <pull request number>] [--head <sha>]";

const pullsEndpoint = "repos/{owner}/{repo}/pulls?state=all&per_page=100";
const sha = /^[0-9a-f]{7,40}$/i;

type Parsed = { title: string; except?: number; head?: string };

function parseArgs(args: readonly string[]): Parsed | string {
  let title: string | undefined;
  let except: number | undefined;
  let head: string | undefined;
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
    if (flag === "--head" && value !== undefined && sha.test(value)) {
      head = value.toLowerCase();
      index += 1;
      continue;
    }
    return usage;
  }
  if (title === undefined || title.trim() === "") return usage;
  return {
    title,
    ...(except === undefined ? {} : { except }),
    ...(head === undefined ? {} : { head }),
  };
}

function stateOf(value: unknown): PullRequestTitle["state"] | undefined {
  if (typeof value !== "string") return undefined;
  const state = value.toLowerCase();
  if (state === "open") return "open";
  if (state === "closed") return "closed";
  return undefined;
}

function headShaOf(entry: { head?: unknown }): string | undefined {
  if (entry.head === undefined || entry.head === null || typeof entry.head !== "object") {
    return undefined;
  }
  const shaValue = (entry.head as { sha?: unknown }).sha;
  return typeof shaValue === "string" && sha.test(shaValue) ? shaValue.toLowerCase() : undefined;
}

function rowOf(entry: unknown, index: number): PullRequestTitle {
  const pull = entry as {
    number?: unknown;
    title?: unknown;
    state?: unknown;
    merged_at?: unknown;
    head?: unknown;
  };
  const state = stateOf(pull.state);
  const mergedAt = pull.merged_at ?? null;
  if (
    typeof pull.number !== "number" ||
    typeof pull.title !== "string" ||
    state === undefined ||
    (mergedAt !== null && typeof mergedAt !== "string")
  ) {
    throw new Error(`gh api ${pullsEndpoint} entry ${index} is not a pull request title row.`);
  }
  const headSha = headShaOf(pull);
  return {
    number: pull.number,
    title: pull.title,
    state,
    mergedAt,
    ...(headSha === undefined ? {} : { headSha }),
  };
}

function listPullRequests(): PullRequestTitle[] {
  const run = spawnSync("gh", ["api", "--paginate", "--slurp", pullsEndpoint], {
    encoding: "utf8",
    maxBuffer: 1 << 28,
  });
  if (run.error !== undefined || run.status !== 0) {
    throw new Error(`gh api ${pullsEndpoint} failed: ${run.error?.message ?? run.stderr.trim()}`);
  }
  const pages = JSON.parse(run.stdout) as unknown;
  const listed = Array.isArray(pages) ? pages.flat() : pages;
  if (!Array.isArray(listed)) {
    throw new Error(`gh api ${pullsEndpoint} gave no list of pull requests.`);
  }
  return listed.map(rowOf);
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
      head: parsed.head,
    });
    if (problems.length > 0) {
      for (const problem of problems) console.error(problem);
      return 1;
    }
    console.log("No other non-merged pull request has this title or a near-identical one.");
    return 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

process.exitCode = main(process.argv.slice(2));
