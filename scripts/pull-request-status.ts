import { type RequiredCheck, field, numberOf, textOf } from "#/scripts/github-api.ts";

type PullRequestState = "open" | "closed" | "merged";

export type PullRequest = {
  number: number;
  state: PullRequestState;
  draft: boolean;
  mergeableState: string;
  baseRef: string;
  headRef: string;
  headSha: string;
};

export type OwningPullRequest = {
  number: number;
  state: PullRequestState;
  baseRef: string;
};

export type CheckRun = {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  appId: number | undefined;
};

type Verdict = "can merge" | "pending" | "blocked";

export type SourceCopy =
  | { kind: "same" | "absent" }
  | { kind: "behind" | "apart"; headSha: string };

type Status = { verdict: Verdict; onGithubOnly: boolean; head: string; lines: string[] };

type Reading = { blockers: string[]; pending: string[]; notes: string[] };

const passingConclusions: ReadonlySet<string> = new Set(["success", "skipped", "neutral"]);

const newestReleasesHint =
  "If its message says a pin is behind and that pin's build(deps) pull request has merged, merge the base branch into this one: a re-run uses the pull request's old merge with the base.";

function sha7(sha: string): string {
  return sha.slice(0, 7);
}

function shellWord(value: string): string {
  return /^[\w./-]+$/.test(value) ? value : `'${value.replaceAll("'", "'\\''")}'`;
}

function retarget(pull: PullRequest, base: string): string {
  return `gh api -X PATCH repos/{owner}/{repo}/pulls/${pull.number} -f base=${shellWord(base)}`;
}

function baseReading(
  pull: PullRequest,
  defaultBranch: string,
  owners: readonly OwningPullRequest[],
): string[] {
  if (pull.baseRef === defaultBranch) return [];
  const owner = owners.reduce<OwningPullRequest | undefined>(
    (latest, candidate) =>
      latest === undefined || candidate.number > latest.number ? candidate : latest,
    undefined,
  );
  if (owner === undefined) {
    return [
      `Its base \`${pull.baseRef}\` is not \`${defaultBranch}\` and no pull request has that branch.`,
    ];
  }
  const own = `Its base \`${pull.baseRef}\` is the branch of pull request #${owner.number}`;
  if (owner.state === "open") {
    return [
      `${own}, which has not merged, so a merge here lands on \`${pull.baseRef}\` and not on \`${defaultBranch}\`. Merge #${owner.number} first, then run this again.`,
    ];
  }
  const outcome =
    owner.state === "merged" ? "merged into" : "was closed without merging, and was based on";
  return [
    `${own}, which ${outcome} \`${owner.baseRef}\`, so a merge here lands on \`${pull.baseRef}\` and never reaches \`${owner.baseRef}\`. Retarget it: ${retarget(pull, owner.baseRef)}`,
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

function hasPassed({ conclusion }: CheckRun): boolean {
  return conclusion !== null && passingConclusions.has(conclusion);
}

function newestOf(runs: readonly CheckRun[]): CheckRun[] {
  return runs.filter(
    (run) => run === latestRun(runs, { context: run.name, integrationId: run.appId }),
  );
}

function finished({ name, conclusion }: CheckRun, head: string): string {
  const hint = name === "newest-releases" ? ` ${newestReleasesHint}` : "";
  return `check \`${name}\` finished ${conclusion ?? "without a conclusion"} on ${head}.${hint}`;
}

function readingWithoutRule(head: string, runs: readonly CheckRun[], recorded: boolean): Reading {
  const newest = newestOf(runs);
  const ended = newestOf(
    runs.filter(
      (run) =>
        run.status === "completed" && (run.conclusion !== "cancelled" || newest.includes(run)),
    ),
  );
  const unfinished = newest.filter(({ status }) => status !== "completed");
  return {
    blockers: ended.filter((run) => !hasPassed(run)).map((run) => `The ${finished(run, head)}`),
    pending: recorded
      ? []
      : [
          `No record here or on TanStack Source says that the local checks passed on ${head}. Run node scripts/open-checked-pull-request.ts, or run this again in the checkout that ran it.`,
        ],
    notes: [
      "The default branch has no rule that requires a check, so the local record, both heads and any red check decide.",
      ...(recorded ? [`The local checks passed on ${head}.`] : []),
      ...(unfinished.length === 0
        ? []
        : [
            `Still to end on ${head}: ${unfinished.map(({ name }) => `\`${name}\``).join(", ")}. A merge does not wait for them, but one that ends red blocks it.`,
          ]),
    ],
  };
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
    } else if (hasPassed(run)) {
      reading.notes.push(`Required check \`${check.context}\` passed on ${head}.`);
    } else {
      reading.blockers.push(`Required ${finished(run, head)}`);
    }
  }
  return reading;
}

function sourceReading(head: string, copy: SourceCopy): Reading {
  const noted = (note: string): Reading => ({ blockers: [], pending: [], notes: [note] });
  switch (copy.kind) {
    case "same":
      return { blockers: [], pending: [], notes: [] };
    case "absent":
      return noted("TanStack Source has no open pull request of this branch.");
    case "behind":
      return noted(
        `TanStack Source still holds ${sha7(copy.headSha)}, which is older than ${head}, so it refuses the merge.`,
      );
    case "apart":
      return {
        blockers: [],
        pending: [
          `TanStack Source holds ${sha7(copy.headSha)}, which ${head} on GitHub does not contain. Wait until both hold one commit, then run this again.`,
        ],
        notes: [],
      };
  }
}

export function statusOf(input: {
  pull: PullRequest;
  defaultBranch: string;
  owners: readonly OwningPullRequest[];
  required: readonly RequiredCheck[];
  runs: readonly CheckRun[];
  recorded: boolean;
  copy: SourceCopy;
}): Status {
  const { pull, defaultBranch, owners, required, runs, recorded, copy } = input;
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
  const isOpen = pull.state === "open";
  const readings = [
    own,
    ...(isOpen ? [mergeabilityReading(pull)] : []),
    ...(required.length > 0 ? [checkReading(head, required, runs)] : []),
    ...(isOpen && required.length === 0 ? [readingWithoutRule(head, runs, recorded)] : []),
    ...(isOpen ? [sourceReading(head, copy)] : []),
  ];
  const blockers = readings.flatMap((reading) => reading.blockers);
  const pending = readings.flatMap((reading) => reading.pending);
  const verdict: Verdict =
    blockers.length > 0 ? "blocked" : pending.length > 0 ? "pending" : "can merge";
  return {
    verdict,
    onGithubOnly: copy.kind !== "same",
    head,
    lines: [
      ...blockers.map((line) => `blocker: ${line}`),
      ...pending.map((line) => `pending: ${line}`),
      ...readings.flatMap((reading) => reading.notes.map((line) => `note: ${line}`)),
    ],
  };
}

export function describeStatus({ verdict, onGithubOnly, head, lines }: Status): string {
  const closing = {
    "can merge": `CAN MERGE on ${head}${onGithubOnly ? ", but only on GitHub" : ""}.`,
    pending: `PENDING on ${head}: this is not a verdict, run it again once what is pending above has ended.`,
    blocked: `BLOCKED on ${head}.`,
  }[verdict];
  return [...lines, closing].join("\n");
}

function stateOf(state: unknown, merged: boolean): PullRequestState {
  if (merged) return "merged";
  if (state === "open" || state === "closed") return state;
  throw new Error("the pull request's state is neither open nor closed.");
}

export function parsePullRequest(pull: unknown): PullRequest {
  const draft = field(pull, "draft");
  return {
    number: numberOf(field(pull, "number"), "the pull request's number"),
    state: stateOf(field(pull, "state"), field(pull, "merged") === true),
    draft: draft === true,
    mergeableState: textOf(field(pull, "mergeable_state"), "the pull request's mergeable_state"),
    baseRef: textOf(field(field(pull, "base"), "ref"), "the pull request's base ref"),
    headRef: textOf(field(field(pull, "head"), "ref"), "the pull request's head ref"),
    headSha: textOf(field(field(pull, "head"), "sha"), "the pull request's head sha"),
  };
}

export function parseOwners(pulls: unknown, headRef: string): OwningPullRequest[] {
  if (!Array.isArray(pulls))
    throw new Error("the pull requests of the base branch are not a list.");
  return pulls
    .filter((pull) => field(field(pull, "head"), "ref") === headRef)
    .map((pull) => ({
      number: numberOf(field(pull, "number"), "a pull request's number"),
      state: stateOf(field(pull, "state"), typeof field(pull, "merged_at") === "string"),
      baseRef: textOf(field(field(pull, "base"), "ref"), "a pull request's base ref"),
    }));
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
