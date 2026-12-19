export const gateName = "gate";

export const actionsApp = "github-actions";

type RequiredCheck = { name: string; workflow: string };

export const requiredChecks: readonly RequiredCheck[] = [
  { name: "verify", workflow: ".github/workflows/ci.yml" },
  { name: "fails-first", workflow: ".github/workflows/fails-first.yml" },
  { name: "fallow", workflow: ".github/workflows/pull-request.yml" },
  { name: "fixes-carry-tests", workflow: ".github/workflows/pull-request.yml" },
  { name: "newest-releases", workflow: ".github/workflows/newest-releases-on-pr.yml" },
];

export const referenceCoverage = {
  context: "reference-coverage",
  required: false,
  manifest: "packages/core/spec/contract-manifest.json",
} as const;

export const hashLength = 24;

export type CheckRunReading = {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  app: string | undefined;
};

export type StatusReading = { context: string; state: string; description: string };

export type GateInput = {
  head: string;
  checkRuns: readonly CheckRunReading[];
  statuses: readonly StatusReading[];
  manifestHash: string | undefined;
  referenceRequired: boolean;
};

type GateVerdict = "pass" | "wait" | "fail";

type GateReading = { verdict: GateVerdict; lines: string[] };

type Line = { verdict: GateVerdict; text: string };

const finished = "completed";

function latestRun(runs: readonly CheckRunReading[], name: string): CheckRunReading | undefined {
  return runs
    .filter((run) => run.name === name && run.app === actionsApp)
    .reduce<CheckRunReading | undefined>(
      (latest, run) => (latest === undefined || run.id > latest.id ? run : latest),
      undefined,
    );
}

function runLine(runs: readonly CheckRunReading[], { name }: RequiredCheck): Line {
  const run = latestRun(runs, name);
  if (run === undefined) {
    return { verdict: "wait", text: `${name}: no run of GitHub Actions has reported it yet.` };
  }
  if (run.status !== finished) return { verdict: "wait", text: `${name}: ${run.status}.` };
  if (run.conclusion === "success") return { verdict: "pass", text: `${name}: success.` };
  return {
    verdict: "fail",
    text: `${name}: ${run.conclusion ?? "no conclusion"}. Only success passes; a skipped job does not.`,
  };
}

export function statusDescription(head: string, manifestHash: string, inventoryHash: string) {
  return `head=${head} manifest=${manifestHash.slice(0, hashLength)} inventory=${inventoryHash.slice(0, hashLength)}`;
}

const descriptionPattern = new RegExp(
  `^head=([0-9a-f]{40}) manifest=([0-9a-f]{${hashLength}}) inventory=([0-9a-f]{${hashLength}})$`,
);

export function parseStatusDescription(
  description: string,
): { head: string; manifest: string; inventory: string } | undefined {
  const match = descriptionPattern.exec(description);
  return match === null
    ? undefined
    : { head: match[1] ?? "", manifest: match[2] ?? "", inventory: match[3] ?? "" };
}

function coverageLine({ head, statuses, manifestHash }: GateInput): Line {
  const context = referenceCoverage.context;
  const status = statuses.find((reading) => reading.context === context);
  if (status === undefined) {
    return {
      verdict: "wait",
      text: `${context}: no status on ${head}. The private repository posts it once it has checked this head.`,
    };
  }
  if (status.state === "pending") return { verdict: "wait", text: `${context}: pending.` };
  if (status.state !== "success") {
    return { verdict: "fail", text: `${context}: ${status.state}. ${status.description}` };
  }
  const described = parseStatusDescription(status.description);
  if (described === undefined) {
    return {
      verdict: "fail",
      text: `${context}: its description is not \`head=<sha> manifest=<hash> inventory=<hash>\`: ${status.description}`,
    };
  }
  if (described.head !== head) {
    return {
      verdict: "fail",
      text: `${context}: it names head ${described.head}, not ${head}, so it checked another commit.`,
    };
  }
  if (manifestHash === undefined) {
    return {
      verdict: "fail",
      text: `${context}: ${referenceCoverage.manifest} is missing at ${head}, so no manifest hash can be compared.`,
    };
  }
  if (described.manifest !== manifestHash.slice(0, hashLength)) {
    return {
      verdict: "fail",
      text: `${context}: it checked manifest ${described.manifest}, and ${referenceCoverage.manifest} at ${head} hashes to ${manifestHash.slice(0, hashLength)}.`,
    };
  }
  return { verdict: "pass", text: `${context}: success for this head and this manifest.` };
}

export function evaluateGate(input: GateInput): GateReading {
  const lines = [
    ...requiredChecks.map((check) => runLine(input.checkRuns, check)),
    ...(input.referenceRequired ? [coverageLine(input)] : []),
  ];
  const verdict: GateVerdict = lines.some((line) => line.verdict === "fail")
    ? "fail"
    : lines.some((line) => line.verdict === "wait")
      ? "wait"
      : "pass";
  return { verdict, lines: lines.map((line) => line.text) };
}

type GateCheckRun = {
  name: string;
  head_sha: string;
  status: "in_progress" | "completed";
  conclusion?: "success" | "failure";
  output: { title: string; summary: string };
};

export function gateCheckRun(head: string, { verdict, lines }: GateReading): GateCheckRun {
  const summary = lines.join("\n");
  if (verdict === "pass") {
    return {
      name: gateName,
      head_sha: head,
      status: "completed",
      conclusion: "success",
      output: { title: "Every required check passed", summary },
    };
  }
  if (verdict === "fail") {
    return {
      name: gateName,
      head_sha: head,
      status: "completed",
      conclusion: "failure",
      output: { title: "A required check did not pass", summary },
    };
  }
  return {
    name: gateName,
    head_sha: head,
    status: "in_progress",
    output: { title: "Waiting for the required checks to finish", summary },
  };
}

export const readAttempts = 3;
export const readDelay = 5_000;

export async function retrying<Value>(
  attempt: () => Promise<Value>,
  sleep: (milliseconds: number) => Promise<void>,
): Promise<Value> {
  for (let tried = 1; ; tried += 1) {
    try {
      return await attempt();
    } catch (error) {
      if (tried >= readAttempts) throw error;
      await sleep(readDelay);
    }
  }
}

export const outsideTheGate: readonly { name: string; reason: string }[] = [
  {
    name: "notify",
    reason: "tells the owner's bot about a pull request's text and decides nothing about its code",
  },
];
