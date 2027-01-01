import { field, ghApiJson, ghApiPages, parseRequiredChecks } from "#/scripts/github-api.ts";
import { headOnSource } from "#/scripts/pull-request-check/forge.ts";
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

function sourceHeadOf({ headRef }: PullRequest): { headSha: string | undefined } | undefined {
  try {
    return { headSha: headOnSource(process.cwd(), headRef) };
  } catch (error) {
    console.error(String(error));
    return undefined;
  }
}

function holdsOnGithub(pull: PullRequest, older: string): boolean {
  try {
    const compared = ghApiJson(`repos/{owner}/{repo}/compare/${older}...${pull.headSha}`);
    return field(compared, "status") === "ahead";
  } catch {
    return false;
  }
}

function sourceCopyOf(pull: PullRequest): SourceCopy {
  const source = sourceHeadOf(pull);
  if (source === undefined) return { kind: "unread" };
  const { headSha } = source;
  if (headSha === undefined) return { kind: "absent" };
  if (headSha === pull.headSha) return { kind: "same" };
  return { kind: holdsOnGithub(pull, headSha) ? "behind" : "apart", headSha };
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
        ghApiPages(`repos/{owner}/{repo}/commits/${pull.headSha}/check-runs?per_page=100`),
      ),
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
