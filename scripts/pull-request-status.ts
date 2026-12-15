import { field } from "#/scripts/bot-review-replies.ts";

export type PullRequest = {
  number: number;
  state: string;
  draft: boolean;
  mergeableState: string;
  baseRef: string;
  headRef: string;
  headSha: string;
};

export type OwningPullRequest = { number: number; merged: boolean };

export type RequiredCheck = { context: string; integrationId: number | undefined };

export type CheckRun = {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  appId: number | undefined;
};

export type Verdict = "can merge" | "pending" | "blocked";

export type Status = { verdict: Verdict; head: string; lines: string[] };

type Reading = { blockers: string[]; pending: string[]; notes: string[] };

const behindHint =
  "If its message says a pin is behind and that pin's build(deps) pull request has merged, merge the base branch into this one: a re-run uses the pull request's old merge with the base.";

function sha7(sha: string): string {
  return sha.slice(0, 7);
}

function retarget(pull: PullRequest, defaultBranch: string): string {
  return `gh api -X PATCH repos/{owner}/{repo}/pulls/${pull.number} -f base=${defaultBranch}`;
}

function baseReading(
  pull: PullRequest,
  defaultBranch: string,
  owners: readonly OwningPullRequest[],
): string[] {
  if (pull.baseRef === defaultBranch) return [];
  const merged = owners.find((owner) => owner.merged);
  if (merged !== undefined) {
    return [
      `Its base \`${pull.baseRef}\` is the branch of merged pull request #${merged.number}, so a merge lands there and never reaches \`${defaultBranch}\`. Retarget it: ${retarget(pull, defaultBranch)}`,
    ];
  }
  const open = owners[0];
  return [
    open === undefined
      ? `Its base \`${pull.baseRef}\` is not \`${defaultBranch}\` and no pull request has that branch.`
      : `Its base \`${pull.baseRef}\` is the branch of pull request #${open.number}, which has not merged, so a merge lands there and not on \`${defaultBranch}\`. Merge #${open.number} first, then retarget this one: ${retarget(pull, defaultBranch)}`,
  ];
}

function mergeabilityReading(pull: PullRequest): Reading {
  if (pull.mergeableState === "dirty") {
    return {
      blockers: [
        `It conflicts with \`${pull.baseRef}\`. Merge \`${pull.baseRef}\` into the branch through the commit-msg hook and resolve the conflict.`,
      ],
      pending: [],
      notes: [],
    };
  }
  if (pull.mergeableState === "unknown") {
    return {
      blockers: [],
      pending: ["GitHub has not computed whether it conflicts. Run this again."],
      notes: [],
    };
  }
  return {
    blockers: [],
    pending: [],
    notes:
      pull.mergeableState === "behind"
        ? ["It is behind its base and needs nothing: the ruleset does not require it up to date."]
        : [],
  };
}

function latestRun(
  runs: readonly CheckRun[],
  { context, integrationId }: RequiredCheck,
): CheckRun | undefined {
  return runs
    .filter(
      (run) => run.name === context && (integrationId === undefined || run.appId === integrationId),
    )
    .reduce<CheckRun | undefined>(
      (latest, run) => (latest === undefined || run.id > latest.id ? run : latest),
      undefined,
    );
}

function checkReading(
  head: string,
  required: readonly RequiredCheck[],
  runs: readonly CheckRun[],
): Reading {
  const reading: Reading = { blockers: [], pending: [], notes: [] };
  for (const check of required) {
    const run = latestRun(runs, check);
    if (run === undefined) {
      reading.pending.push(`Required check \`${check.context}\` has not reported on ${head}.`);
    } else if (run.status !== "completed") {
      reading.pending.push(`Required check \`${check.context}\` is ${run.status} on ${head}.`);
    } else if (run.conclusion === "success") {
      reading.notes.push(`Required check \`${check.context}\` passed on ${head}.`);
    } else {
      const hint = check.context === "newest-releases" ? ` ${behindHint}` : "";
      reading.blockers.push(
        `Required check \`${check.context}\` finished ${run.conclusion ?? "without a conclusion"} on ${head}.${hint}`,
      );
    }
  }
  return reading;
}

export function statusOf(input: {
  pull: PullRequest;
  defaultBranch: string;
  owners: readonly OwningPullRequest[];
  required: readonly RequiredCheck[];
  runs: readonly CheckRun[];
}): Status {
  const { pull, defaultBranch, owners, required, runs } = input;
  const head = sha7(pull.headSha);
  const own: Reading = {
    blockers: [
      ...(pull.state === "open" ? [] : [`It is ${pull.state}.`]),
      ...(pull.draft ? ["It is a draft."] : []),
      ...baseReading(pull, defaultBranch, owners),
    ],
    pending: [],
    notes: [],
  };
  const readings = [
    own,
    pull.state === "open" ? mergeabilityReading(pull) : { blockers: [], pending: [], notes: [] },
    checkReading(head, required, runs),
  ];
  const blockers = readings.flatMap((reading) => reading.blockers);
  const pending = readings.flatMap((reading) => reading.pending);
  const verdict: Verdict =
    blockers.length > 0 ? "blocked" : pending.length > 0 ? "pending" : "can merge";
  return {
    verdict,
    head,
    lines: [
      ...blockers.map((line) => `blocker: ${line}`),
      ...pending.map((line) => `pending: ${line}`),
      ...readings.flatMap((reading) => reading.notes.map((line) => `note: ${line}`)),
    ],
  };
}

export function describeStatus({ verdict, head, lines }: Status): string {
  const closing = {
    "can merge": `CAN MERGE on ${head}.`,
    pending: `PENDING on ${head}: this is not a verdict, run it again once the checks report.`,
    blocked: `BLOCKED on ${head}.`,
  }[verdict];
  return [...lines, closing].join("\n");
}

function numberOf(value: unknown, what: string): number {
  if (typeof value !== "number") throw new Error(`${what} is not a number.`);
  return value;
}

function textOf(value: unknown, what: string): string {
  if (typeof value !== "string") throw new Error(`${what} is not text.`);
  return value;
}

export function parsePullRequest(pull: unknown): PullRequest {
  const draft = field(pull, "draft");
  return {
    number: numberOf(field(pull, "number"), "the pull request's number"),
    state:
      field(pull, "merged") === true
        ? "merged"
        : textOf(field(pull, "state"), "the pull request's state"),
    draft: draft === true,
    mergeableState: textOf(field(pull, "mergeable_state"), "the pull request's mergeable_state"),
    baseRef: textOf(field(field(pull, "base"), "ref"), "the pull request's base ref"),
    headRef: textOf(field(field(pull, "head"), "ref"), "the pull request's head ref"),
    headSha: textOf(field(field(pull, "head"), "sha"), "the pull request's head sha"),
  };
}

export function parseOwners(pulls: unknown): OwningPullRequest[] {
  if (!Array.isArray(pulls))
    throw new Error("the pull requests of the base branch are not a list.");
  return pulls.map((pull) => ({
    number: numberOf(field(pull, "number"), "a pull request's number"),
    merged: field(pull, "merged_at") !== null && field(pull, "merged_at") !== undefined,
  }));
}

export function parseRequiredChecks(rules: unknown): RequiredCheck[] {
  if (!Array.isArray(rules)) throw new Error("the rules of the default branch are not a list.");
  return rules
    .filter((rule) => field(rule, "type") === "required_status_checks")
    .flatMap((rule) => {
      const checks = field(field(rule, "parameters"), "required_status_checks");
      if (!Array.isArray(checks)) throw new Error("a required_status_checks rule lists no checks.");
      return checks.map((check) => {
        const integrationId = field(check, "integration_id");
        return {
          context: textOf(field(check, "context"), "a required check's context"),
          integrationId: typeof integrationId === "number" ? integrationId : undefined,
        };
      });
    });
}

export function parseCheckRuns(pages: unknown): CheckRun[] {
  if (!Array.isArray(pages)) throw new Error("the check runs are not a list of pages.");
  return pages.flatMap((page) => {
    const runs = field(page, "check_runs");
    if (!Array.isArray(runs)) throw new Error("a page of check runs has no check_runs list.");
    return runs.map((run) => {
      const conclusion = field(run, "conclusion");
      const appId = field(field(run, "app"), "id");
      return {
        id: numberOf(field(run, "id"), "a check run's id"),
        name: textOf(field(run, "name"), "a check run's name"),
        status: textOf(field(run, "status"), "a check run's status"),
        conclusion: typeof conclusion === "string" ? conclusion : null,
        appId: typeof appId === "number" ? appId : undefined,
      };
    });
  });
}
