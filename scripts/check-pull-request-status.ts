import { field, ghApiJson, ghApiPages, parseRequiredChecks } from "#/scripts/github-api.ts";
import { headOnSource, runOnSource } from "#/scripts/pull-request-check/forge.ts";
import { keptFor } from "#/scripts/pull-request-check/kept.ts";
import {
  type PullRequest,
  type SourceCopy,
  describeStatus,
  parseCheckRuns,
  parseOwners,
  parsePullRequest,
  statusOf,
} from "#/scripts/pull-request-status.ts";

const usage = "usage: check-pull-request-status.ts <pull request number>";

function holdsOnGithub(pull: PullRequest, commit: string): boolean {
  try {
    const compared = ghApiJson(`repos/{owner}/{repo}/compare/${commit}...${pull.headSha}`);
    return field(compared, "status") === "ahead";
  } catch (error) {
    if (!String(error).includes("HTTP 404")) throw error;
    return false;
  }
}

function sourceCopyOf(pull: PullRequest): SourceCopy {
  if (pull.state !== "open") return { kind: "absent" };
  const headSha = headOnSource(process.cwd(), pull.headRef);
  if (headSha === undefined) return { kind: "absent" };
  if (headSha === pull.headSha) return { kind: "same" };
  return { kind: holdsOnGithub(pull, headSha) ? "behind" : "apart", headSha };
}

function hasRecord({ headSha, baseRef, headRef }: PullRequest): boolean {
  const checked = { head: headSha, base: baseRef };
  return (
    keptFor(process.cwd(), checked) !== undefined ||
    runOnSource(process.cwd(), checked, headRef) !== undefined
  );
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
      runs: parseCheckRuns(
        ghApiPages(
          `repos/{owner}/{repo}/commits/${pull.headSha}/check-runs?filter=all&per_page=100`,
        ),
      ),
      recorded: required.length === 0 && pull.state === "open" && hasRecord(pull),
      copy: sourceCopyOf(pull),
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
