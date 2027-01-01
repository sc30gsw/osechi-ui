import { field, ghApiJson, ghApiPages, parseRequiredChecks } from "#/scripts/github-api.ts";
import { headOnSource } from "#/scripts/pull-request-check/forge.ts";
import {
  describeStatus,
  parseCheckRuns,
  parseOwners,
  parsePullRequest,
  statusOf,
} from "#/scripts/pull-request-status.ts";

const usage = "usage: check-pull-request-status.ts <pull request number>";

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
      runs: parseCheckRuns(
        ghApiPages(`repos/{owner}/{repo}/commits/${pull.headSha}/check-runs?per_page=100`),
      ),
      sourceHead: headOnSource(process.cwd(), pull.headRef),
    });
    const text = describeStatus(status);
    const canMerge = status.verdict.startsWith("can merge");
    if (canMerge) console.log(text);
    else console.error(text);
    return canMerge ? 0 : 1;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

process.exitCode = main(process.argv.slice(2));
