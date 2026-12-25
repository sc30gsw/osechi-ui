import { readFileSync } from "node:fs";
import { ghApiJson } from "#/scripts/github-api.ts";
import { gitRun, pushesIn } from "#/scripts/git.ts";
import {
  type Answer,
  type Contains,
  mergedBranchProblems,
  pullRequestsIn,
} from "#/scripts/merged-pull-requests.ts";

const lookupTimeoutMs = 3000;
const remoteOnGitHub =
  /(?:github\.com[:/]|source\.tanstack\.com\/@)(?<owner>[^/]+)\/(?<name>[^/]+?)(?:\.git)?\/?$/;

const { owner, name } = remoteOnGitHub.exec(process.argv[2] ?? "")?.groups ?? {};

function mergedFrom(branch: string): Answer {
  const head = encodeURIComponent(`${owner}:${branch}`);
  try {
    const answer = ghApiJson(
      `repos/${owner}/${name}/pulls?head=${head}&state=closed&per_page=100`,
      {
        timeoutMs: lookupTimeoutMs,
      },
    );
    return { pullRequests: pullRequestsIn(answer) };
  } catch (error) {
    const said = error instanceof Error ? error.message : String(error);
    return { unanswered: said.replaceAll(/\s+/g, " ").trim() };
  }
}

const contains: Contains = (commit, pushed) => {
  if (gitRun(["cat-file", "-e", `${commit}^{commit}`]).status !== 0) return undefined;
  const { status } = gitRun(["merge-base", "--is-ancestor", commit, pushed]);
  return status === 0 ? true : status === 1 ? false : undefined;
};

if (owner !== undefined && name !== undefined) {
  const { refusals, notes } = mergedBranchProblems(
    pushesIn(readFileSync(0, "utf8")),
    mergedFrom,
    contains,
  );
  for (const line of [...notes, ...refusals]) console.error(line);
  process.exitCode = refusals.length === 0 ? 0 : 1;
}
