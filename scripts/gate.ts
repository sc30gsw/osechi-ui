export const gateName = "gate";

export const actionsApp = "github-actions";

type RequiredCheck = { name: string; workflow: string; requiredByRuleset?: true };

export const requiredChecks: readonly RequiredCheck[] = [
  { name: "verify", workflow: ".github/workflows/ci.yml", requiredByRuleset: true },
  { name: "fails-first", workflow: ".github/workflows/fails-first.yml" },
  { name: "fallow", workflow: ".github/workflows/pull-request.yml" },
  { name: "fixes-carry-tests", workflow: ".github/workflows/pull-request.yml" },
  {
    name: "newest-releases",
    workflow: ".github/workflows/newest-releases-on-pr.yml",
    requiredByRuleset: true,
  },
];

export const gatedChecks: readonly RequiredCheck[] = requiredChecks.filter(
  ({ requiredByRuleset }) => requiredByRuleset === undefined,
);

export const rulesetChecks: readonly string[] = requiredChecks
  .filter(({ requiredByRuleset }) => requiredByRuleset !== undefined)
  .map(({ name }) => name);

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
    ...gatedChecks.map((check) => runLine(input.checkRuns, check)),
    ...(input.referenceRequired ? [coverageLine(input)] : []),
  ];
  const verdict: GateVerdict = lines.some((line) => line.verdict === "fail")
    ? "fail"
    : lines.some((line) => line.verdict === "wait")
      ? "wait"
      : "pass";
  return { verdict, lines: lines.map((line) => line.text) };
}

type Reader = {
  read: () => Promise<GateInput | "superseded">;
  sleep: (milliseconds: number) => Promise<void>;
  now: () => number;
};

export const pollInterval = 60_000;
export const gateDeadline = 110 * 60_000;

export async function waitForGate(
  { read, sleep, now }: Reader,
  deadline: number = gateDeadline,
): Promise<GateReading> {
  const started = now();
  for (;;) {
    let reading: GateReading;
    try {
      const input = await read();
      if (input === "superseded") {
        return {
          verdict: "fail",
          lines: ["The pull request has a newer head. The check of that head decides."],
        };
      }
      reading = evaluateGate(input);
    } catch (error) {
      reading = {
        verdict: "wait",
        lines: [
          `GitHub could not be read: ${error instanceof Error ? error.message : String(error)}`,
        ],
      };
    }
    if (reading.verdict !== "wait") return reading;
    if (now() - started >= deadline) {
      return {
        verdict: "fail",
        lines: [
          `Still waiting after ${Math.round(deadline / 60_000)} minutes, so the gate is red, not skipped:`,
          ...reading.lines,
        ],
      };
    }
    await sleep(pollInterval);
  }
}

export const outsideTheGate: readonly { name: string; reason: string }[] = [
  { name: gateName, reason: "the gate itself" },
  {
    name: "notify",
    reason: "tells the owner's bot about a pull request's text and decides nothing about its code",
  },
];
