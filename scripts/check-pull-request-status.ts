import { field, ghApiJson } from "#/scripts/github-api.ts";
import {
  describeStatus,
  parseCheckRuns,
  parseOwners,
  parsePullRequest,
  parseRequiredChecks,
  statusOf,
} from "#/scripts/pull-request-status.ts";

const usage = "usage: check-pull-request-status.ts <pull request number>";
const pageSize = 100;

function checkRunPages(sha: string): unknown[] {
  const pages: unknown[] = [];
  for (let page = 1; ; page += 1) {
    const answer = ghApiJson(
      `repos/{owner}/{repo}/commits/${sha}/check-runs?per_page=${pageSize}&page=${page}`,
    );
    pages.push(answer);
    if (parseCheckRuns([answer]).length < pageSize) return pages;
  }
}

function main(args: readonly string[]): number {
  const [number, ...extra] = args;
  if (number === undefined || extra.length > 0 || !/^[1-9]\d*$/.test(number)) {
    console.error(usage);
    return 2;
  }
  try {
    const pull = parsePullRequest(ghApiJson(`repos/{owner}/{repo}/pulls/${number}`));
    const repository = ghApiJson("repos/{owner}/{repo}");
    const defaultBranch = field(repository, "default_branch");
    if (typeof defaultBranch !== "string") throw new Error("the repository has no default_branch.");
    const owners =
      pull.baseRef === defaultBranch
        ? []
        : parseOwners(
            ghApiJson(
              `repos/{owner}/{repo}/pulls?head={owner}%3A${encodeURIComponent(pull.baseRef)}&state=all`,
            ),
            pull.baseRef,
          );
    const required = parseRequiredChecks(
      ghApiJson(`repos/{owner}/{repo}/rules/branches/${defaultBranch}`),
    );
    const status = statusOf({
      pull,
      defaultBranch,
      owners,
      required,
      runs: parseCheckRuns(checkRunPages(pull.headSha)),
    });
    const text = describeStatus(status);
    if (status.verdict === "can merge") console.log(text);
    else console.error(text);
    return status.verdict === "can merge" ? 0 : 1;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

process.exitCode = main(process.argv.slice(2));
