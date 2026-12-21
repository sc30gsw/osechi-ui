import { createHash } from "node:crypto";
import { type GitHubRest, field, textAt } from "#/scripts/github-api.ts";

export const gateName = "gate";

type RequiredCheck = { name: string; workflow: string; requiredByRuleset?: true };

export const requiredChecks: readonly RequiredCheck[] = [
  { name: "verify", workflow: ".github/workflows/ci.yml", requiredByRuleset: true },
  { name: "fails-first", workflow: ".github/workflows/fails-first.yml", requiredByRuleset: true },
  { name: "duplicate", workflow: ".github/workflows/pull-request.yml" },
  { name: "fallow", workflow: ".github/workflows/pull-request.yml" },
  { name: "fixes-carry-tests", workflow: ".github/workflows/pull-request.yml" },
  {
    name: "newest-releases",
    workflow: ".github/workflows/newest-releases-on-pr.yml",
    requiredByRuleset: true,
  },
  { name: "text", workflow: ".github/workflows/pull-request-text.yml", requiredByRuleset: true },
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

export type StatusReading = { context: string; state: string; description: string };

export type GateInput = {
  head: string;
  needs: Readonly<Record<string, string>>;
  statuses: readonly StatusReading[];
  manifestHash: string | undefined;
  referenceRequired: boolean;
};

type GateVerdict = "pass" | "wait" | "fail";

type GateReading = { verdict: GateVerdict; lines: string[] };

type Line = { verdict: GateVerdict; text: string };

function needLine(needs: GateInput["needs"], { name }: RequiredCheck): Line {
  const result = needs[name];
  if (result === undefined) {
    return {
      verdict: "fail",
      text: `${name}: the gate job does not list it in needs, so nothing says how it ended.`,
    };
  }
  if (result === "success") return { verdict: "pass", text: `${name}: success.` };
  return {
    verdict: "fail",
    text: `${name}: ${result}. Only success passes; a skipped job does not.`,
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
    ...gatedChecks.map((check) => needLine(input.needs, check)),
    ...(input.referenceRequired ? [coverageLine(input)] : []),
  ];
  const verdict: GateVerdict = lines.some((line) => line.verdict === "fail")
    ? "fail"
    : lines.some((line) => line.verdict === "wait")
      ? "wait"
      : "pass";
  const passed = input.referenceRequired
    ? `every gated check and ${referenceCoverage.context}`
    : "every gated check";
  return {
    verdict,
    lines: [
      ...lines.map((line) => line.text),
      ...(verdict === "pass" ? [`gate: ${passed} passed on ${input.head}.`] : []),
    ],
  };
}

function statusOf(raw: unknown): StatusReading {
  const description = field(raw, "description");
  return {
    context: textAt(raw, "context"),
    state: textAt(raw, "state"),
    description: typeof description === "string" ? description : "",
  };
}

export async function readGateInput(
  github: GitHubRest,
  {
    pullRequest,
    head,
    needs,
    required,
  }: { pullRequest: string; head: string; needs: GateInput["needs"]; required: boolean },
): Promise<GateInput | "superseded"> {
  if (!required) {
    return { head, needs, statuses: [], manifestHash: undefined, referenceRequired: false };
  }
  const pull = await github.call("GET", `pulls/${pullRequest}`);
  if (field(field(pull, "head"), "sha") !== head) return "superseded";
  const [combined, manifest] = await Promise.all([
    github.call("GET", `commits/${head}/status?per_page=100`),
    github.bytes(`contents/${referenceCoverage.manifest}?ref=${head}`),
  ]);
  const statuses = field(combined, "statuses");
  return {
    head,
    needs,
    statuses: Array.isArray(statuses) ? statuses.map(statusOf) : [],
    manifestHash:
      manifest === undefined ? undefined : createHash("sha256").update(manifest).digest("hex"),
    referenceRequired: true,
  };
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
  {
    name: "receipts-fresh",
    reason:
      "can stay red until a later skill-checks run starts it again, so a ruleset that required it would hold a pull request the rerun is about to fix",
  },
];
