import { readFileSync } from "node:fs";
import { ghApiJson } from "#/scripts/github-api.ts";
import { pushesIn } from "#/scripts/git.ts";
import {
  type Answer,
  mergedBranchProblems,
  pullRequestsIn,
} from "#/scripts/merged-pull-requests.ts";

const lookupTimeoutMs = 3000;
const gitHubRemote = /github\.com[:/](?<owner>[^/]+)\/(?<name>[^/]+?)(?:\.git)?\/?$/;

const { owner, name } = gitHubRemote.exec(process.argv[2] ?? "")?.groups ?? {};

function mergedFrom(branch: string): Answer {
  const head = encodeURIComponent(`${owner}:${branch}`);
  try {
    const answer = ghApiJson(
      `repos/${owner}/${name}/pulls?head=${head}&state=closed&per_page=100`,
      [],
      lookupTimeoutMs,
    );
    return { pullRequests: pullRequestsIn(answer) };
  } catch (error) {
    const said = error instanceof Error ? error.message : String(error);
    return { unanswered: said.replaceAll(/\s+/g, " ").trim() };
  }
}

if (owner !== undefined && name !== undefined) {
  const { refusals, notes } = mergedBranchProblems(pushesIn(readFileSync(0, "utf8")), mergedFrom);
  for (const line of [...notes, ...refusals]) console.error(line);
  process.exitCode = refusals.length === 0 ? 0 : 1;
}
