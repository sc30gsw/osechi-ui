import { spawn, spawnSync } from "node:child_process";
import { createServer, type Server } from "node:http";
import { join } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import {
  type CheckRunReading,
  type GateInput,
  type StatusReading,
  actionsApp,
  evaluateGate,
  gateDeadline,
  gateName,
  gatedChecks,
  hashLength,
  outsideTheGate,
  parseStatusDescription,
  pollInterval,
  referenceCoverage,
  requiredChecks,
  rulesetChecks,
  statusDescription,
  waitForGate,
} from "#/scripts/gate.ts";
import { onEveryPullRequest, triggerProblems } from "#/tests/support/triggers.ts";
import { type Workflow, gateJobProblems, workflowAt } from "#/tests/support/workflows.ts";
import { repositoryRoot, workflowFiles } from "#/tests/support/workspace.ts";

const head = "a".repeat(40);
const manifest = "b".repeat(64);
const inventory = "c".repeat(64);

function run(name: string, conclusion: string | null, status = "completed"): CheckRunReading {
  return { id: 1, name, status, conclusion, app: actionsApp };
}

function allGreen(): CheckRunReading[] {
  return requiredChecks.map(({ name }, index) => ({ ...run(name, "success"), id: index + 1 }));
}

function input(change: Partial<GateInput> = {}): GateInput {
  return {
    head,
    checkRuns: allGreen(),
    statuses: [],
    manifestHash: manifest,
    referenceRequired: false,
    ...change,
  };
}

function coverage(description: string, state = "success"): StatusReading {
  return { context: referenceCoverage.context, state, description };
}

const rightDescription = statusDescription(head, manifest, inventory);

describe("what each required check must be for the gate to pass", () => {
  test(
    "the gate passes only when every required check has completed with success on a run of GitHub Actions, and names each that has not",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    () => {
      expect(evaluateGate(input()).verdict).toBe("pass");

      for (const { name } of gatedChecks) {
        const others = allGreen().filter((reading) => reading.name !== name);
        const cases: [string, CheckRunReading[], string][] = [
          ["missing", others, "wait"],
          ["queued", [...others, run(name, null, "queued")], "wait"],
          ["in progress", [...others, run(name, null, "in_progress")], "wait"],
          ["failed", [...others, run(name, "failure")], "fail"],
          ["cancelled", [...others, run(name, "cancelled")], "fail"],
          ["skipped", [...others, run(name, "skipped")], "fail"],
          ["neutral", [...others, run(name, "neutral")], "fail"],
          ["timed out", [...others, run(name, "timed_out")], "fail"],
          ["from another app", [...others, { ...run(name, "success"), app: "someone" }], "wait"],
        ];
        for (const [what, checkRuns, verdict] of cases) {
          const reading = evaluateGate(input({ checkRuns }));
          expect(reading.verdict, `${name} ${what}`).toBe(verdict);
          expect(reading.lines.join("\n"), `${name} ${what}`).toContain(`${name}:`);
        }
      }
    },
  );

  test(
    "a required check that the ruleset requires itself never holds or turns the gate red, so a queue behind verify leaves the gate green",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    () => {
      expect(rulesetChecks).toEqual(["verify", "newest-releases"]);
      for (const name of rulesetChecks) {
        const others = allGreen().filter((reading) => reading.name !== name);
        for (const checkRuns of [
          others,
          [...others, run(name, null, "queued")],
          [...others, run(name, null, "in_progress")],
          [...others, run(name, "failure")],
        ]) {
          expect(evaluateGate(input({ checkRuns })).verdict, name).toBe("pass");
        }
      }
      const onlyGated = allGreen().filter(({ name }) =>
        gatedChecks.some((gated) => gated.name === name),
      );
      expect(evaluateGate(input({ checkRuns: onlyGated })).verdict).toBe("pass");
    },
  );

  test("a later run of a check decides, so a re-run that passes clears an earlier failure", () => {
    const first = allGreen().find(({ name }) => name === gatedChecks[0]?.name);
    const others = allGreen().filter(({ name }) => name !== gatedChecks[0]?.name);
    const checkRuns = [
      ...others,
      { ...(first as CheckRunReading), id: 1, conclusion: "failure" },
      { ...(first as CheckRunReading), id: 9, conclusion: "success" },
    ];

    expect(evaluateGate(input({ checkRuns })).verdict).toBe("pass");
    expect(
      evaluateGate(
        input({
          checkRuns: [
            ...others,
            { ...(first as CheckRunReading), id: 1, conclusion: "success" },
            { ...(first as CheckRunReading), id: 9, conclusion: "failure" },
          ],
        }),
      ).verdict,
    ).toBe("fail");
  });

  test("a failure decides even while another check is still running", () => {
    const [first, second] = gatedChecks.map(({ name }) =>
      allGreen().find((reading) => reading.name === name),
    );
    const others = allGreen().filter(
      ({ name }) => name !== gatedChecks[0]?.name && name !== gatedChecks[1]?.name,
    );
    const checkRuns = [
      ...others,
      { ...(first as CheckRunReading), conclusion: "failure" },
      { ...(second as CheckRunReading), conclusion: null, status: "in_progress" },
    ];

    expect(evaluateGate(input({ checkRuns })).verdict).toBe("fail");
  });
});

describe("the reference-coverage status contract", () => {
  const required = (change: Partial<GateInput>) => input({ referenceRequired: true, ...change });

  test("the status is not required until the owner's token and ruleset exist, and the contract is switched on in one place", () => {
    expect(referenceCoverage.required).toBe(false);
    expect(evaluateGate(input({ statuses: [] })).verdict).toBe("pass");
    expect(evaluateGate(required({ statuses: [] })).verdict).toBe("wait");
  });

  test(
    "when required, a missing, pending, failed, malformed, stale or other-manifest status keeps the gate from passing, and only a success for this head and this manifest passes",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    () => {
      const manifestAt = (hash: string) => hash.slice(0, hashLength);
      const cases: [string, GateInput, string][] = [
        ["missing", required({ statuses: [] }), "wait"],
        ["pending", required({ statuses: [coverage(rightDescription, "pending")] }), "wait"],
        ["failed", required({ statuses: [coverage(rightDescription, "failure")] }), "fail"],
        ["errored", required({ statuses: [coverage(rightDescription, "error")] }), "fail"],
        ["malformed", required({ statuses: [coverage("covered")] }), "fail"],
        [
          "for another head",
          required({
            statuses: [coverage(statusDescription("d".repeat(40), manifest, inventory))],
          }),
          "fail",
        ],
        [
          "for another manifest",
          required({ statuses: [coverage(statusDescription(head, "e".repeat(64), inventory))] }),
          "fail",
        ],
        [
          "with no manifest at this head",
          required({ statuses: [coverage(rightDescription)], manifestHash: undefined }),
          "fail",
        ],
        [
          "from the right head and manifest",
          required({ statuses: [coverage(rightDescription)] }),
          "pass",
        ],
      ];
      for (const [what, given, verdict] of cases) {
        expect(evaluateGate(given).verdict, what).toBe(verdict);
      }
      expect(manifestAt(manifest)).toHaveLength(hashLength);
    },
  );

  test("a required status does not excuse a red check, and a green status does not excuse a missing one", () => {
    const failing = allGreen().map((reading) =>
      reading.name === gatedChecks[0]?.name ? { ...reading, conclusion: "failure" } : reading,
    );

    expect(
      evaluateGate(
        input({
          referenceRequired: true,
          statuses: [coverage(rightDescription)],
          checkRuns: failing,
        }),
      ).verdict,
    ).toBe("fail");
    expect(
      evaluateGate(
        input({ referenceRequired: true, statuses: [coverage(rightDescription)], checkRuns: [] }),
      ).verdict,
    ).toBe("wait");
  });

  test("the description fits GitHub's 140 characters and reads back as the head and the two hashes it was written from", () => {
    expect(rightDescription.length).toBeLessThanOrEqual(140);
    expect(parseStatusDescription(rightDescription)).toEqual({
      head,
      manifest: manifest.slice(0, hashLength),
      inventory: inventory.slice(0, hashLength),
    });
    expect(parseStatusDescription(`${rightDescription} `)).toBeUndefined();
    expect(parseStatusDescription(rightDescription.replace("head=", "sha="))).toBeUndefined();
  });
});

describe("waiting for the gate", () => {
  function reader(inputs: (GateInput | "superseded")[]) {
    const slept: number[] = [];
    let clock = 0;
    let reads = 0;
    return {
      slept,
      reads: () => reads,
      reader: {
        read: async () => {
          reads += 1;
          return inputs[Math.min(reads - 1, inputs.length - 1)] as GateInput | "superseded";
        },
        sleep: async (milliseconds: number) => {
          slept.push(milliseconds);
          clock += milliseconds;
        },
        now: () => clock,
      },
    };
  }

  test("it reads again after a minute while a check has not finished, and returns as soon as the verdict is decided", async () => {
    const pending = input({
      checkRuns: allGreen().filter((reading) => reading.name !== gatedChecks[0]?.name),
    });
    const waiting = reader([pending, pending, input()]);

    expect((await waitForGate(waiting.reader)).verdict).toBe("pass");
    expect(waiting.slept).toEqual([pollInterval, pollInterval]);

    const failing = reader([
      input({ checkRuns: [run(gatedChecks[0]?.name ?? "", "failure")] }),
      input(),
    ]);
    expect((await waitForGate(failing.reader)).verdict).toBe("fail");
    expect(failing.reads()).toBe(1);
  });

  test(
    "a check that never reports turns the gate red at the deadline and names it, so nothing merges unproven",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    async () => {
      const never = reader([
        input({ checkRuns: allGreen().filter((reading) => reading.name !== gatedChecks[0]?.name) }),
      ]);
      const reading = await waitForGate(never.reader);

      expect(reading.verdict).toBe("fail");
      expect(reading.lines.join("\n")).toContain(`${gatedChecks[0]?.name}: no run`);
      expect(never.slept.reduce((sum, value) => sum + value, 0)).toBeGreaterThanOrEqual(
        gateDeadline,
      );
    },
  );

  test(
    "a read that fails is tried again a minute later, and one that never succeeds turns the gate red at the deadline naming the failure",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    async () => {
      let attempts = 0;
      let clock = 0;
      const flaky = {
        read: async () => {
          attempts += 1;
          if (attempts === 1) throw new Error("GET answered 502");
          return input();
        },
        sleep: async (milliseconds: number) => {
          clock += milliseconds;
        },
        now: () => clock,
      };
      expect((await waitForGate(flaky)).verdict).toBe("pass");

      const broken = {
        read: async (): Promise<GateInput> => {
          throw new Error("GET answered 502");
        },
        sleep: flaky.sleep,
        now: flaky.now,
      };
      const reading = await waitForGate(broken);
      expect(reading.verdict).toBe("fail");
      expect(reading.lines.join("\n")).toContain("GitHub could not be read: GET answered 502");
    },
  );

  test("a pull request that has a newer head stops the old head's gate", async () => {
    const moved = reader(["superseded"]);

    expect((await waitForGate(moved.reader)).verdict).toBe("fail");
    expect(moved.slept).toEqual([]);
  });
});

const gateWorkflow = ".github/workflows/gate.yml";
const gateStep = 'node scripts/check-gate.ts "$PULL_REQUEST" "$PULL_REQUEST_HEAD"';

function jobsOf(workflow: Workflow): string[] {
  return Object.keys(workflow.jobs ?? {});
}

function neededBy(workflow: Workflow, name: string): string[] {
  const needs = workflow.jobs?.[name]?.needs;
  return Array.isArray(needs) ? needs.map(String) : typeof needs === "string" ? [needs] : [];
}

describe("the gate workflow and the checks it names", () => {
  test(
    "the gate workflow runs on every pull request, in a read-only gate job named gate whose deadline is longer than the timeout of any job of the workflows it waits for",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    () => {
      const workflow = workflowAt(gateWorkflow);

      expect(jobsOf(workflow)).toEqual([gateName]);
      expect(triggerProblems(workflow.on, onEveryPullRequest)).toEqual([]);
      expect(Number(workflow.jobs?.[gateName]?.["timeout-minutes"]) * 60_000).toBeGreaterThan(
        gateDeadline,
      );
      const longest = Math.max(
        ...gatedChecks.flatMap(({ workflow: file }) =>
          Object.values(workflowAt(file).jobs ?? {}).map((job) => Number(job["timeout-minutes"])),
        ),
      );
      expect(gateDeadline).toBeGreaterThan(longest * 60_000);
      expect(
        gateJobProblems(workflow, gateName, gateStep, {
          checkoutWith: { ref: "${{ github.event.pull_request.base.sha }}" },
          env: {
            GITHUB_TOKEN: "${{ github.token }}",
            PULL_REQUEST: "${{ github.event.pull_request.number }}",
            PULL_REQUEST_HEAD: "${{ github.event.pull_request.head.sha }}",
          },
        }),
      ).toEqual([]);
    },
  );

  test(
    "every required check is a job that a workflow running on every pull request defines, and every other job of those workflows is gathered by a required one or named with its reason",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    () => {
      const named = new Set(requiredChecks.map(({ name }) => name));
      const unnamed: string[] = [];
      for (const check of requiredChecks) {
        const workflow = workflowAt(check.workflow);
        expect(jobsOf(workflow), `${check.workflow} defines ${check.name}`).toContain(check.name);
        expect(triggerProblems(workflow.on, onEveryPullRequest), check.workflow).toEqual([]);
      }
      for (const file of workflowFiles) {
        const workflow = workflowAt(file);
        if (triggerProblems(workflow.on, onEveryPullRequest).length > 0) continue;
        const gathered = new Set(jobsOf(workflow).flatMap((job) => neededBy(workflow, job)));
        for (const job of jobsOf(workflow)) {
          const outside = outsideTheGate.some(({ name }) => name === job);
          if (!named.has(job) && !gathered.has(job) && !outside) unnamed.push(`${file}: ${job}`);
        }
      }

      expect(unnamed).toEqual([]);
      expect(outsideTheGate.every(({ reason }) => reason.length > 0)).toBe(true);
      expect(named.size).toBe(requiredChecks.length);
    },
  );
});

describe("check-gate.ts against a stand-in for the API", () => {
  const script = join(repositoryRoot, "scripts/check-gate.ts");

  async function runAgainst(
    answers: { pullHead: string; runs: CheckRunReading[] },
    pullNumber = "7",
  ): Promise<{ status: number | null; stdout: string }> {
    const server: Server = createServer((request, response) => {
      const path = new URL(request.url ?? "/", "http://stand-in").pathname;
      response.setHeader("content-type", "application/json");
      if (path.endsWith(`/pulls/${pullNumber}`)) {
        response.end(JSON.stringify({ head: { sha: answers.pullHead } }));
      } else if (path.endsWith("/check-runs")) {
        response.end(
          JSON.stringify({
            check_runs: answers.runs.map(({ app, ...rest }) => ({ ...rest, app: { slug: app } })),
          }),
        );
      } else if (path.endsWith("/status")) response.end(JSON.stringify({ statuses: [] }));
      else {
        response.statusCode = 404;
        response.end("{}");
      }
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    const port = typeof address === "object" && address !== null ? address.port : 0;
    try {
      return await new Promise((resolve) => {
        const child = spawn(process.execPath, [script, pullNumber, head], {
          env: {
            ...process.env,
            GITHUB_TOKEN: "token",
            GITHUB_REPOSITORY: "owner/repo",
            GITHUB_API_URL: `http://127.0.0.1:${port}`,
          },
        });
        let stdout = "";
        child.stdout.on("data", (chunk) => {
          stdout += String(chunk);
        });
        child.on("close", (status) => resolve({ status, stdout }));
      });
    } finally {
      server.close();
    }
  }

  test(
    "it exits 0 when every required check succeeded, 1 when one failed, and 1 when the head moved on",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    async () => {
      const green = await runAgainst({ pullHead: head, runs: allGreen() });
      expect(green.status).toBe(0);
      expect(green.stdout).toContain(`gate: every required check passed on ${head}.`);

      const failed = await runAgainst({
        pullHead: head,
        runs: allGreen().map((reading, index) =>
          index === 2 ? { ...reading, conclusion: "failure" } : reading,
        ),
      });
      expect(failed.status).toBe(1);
      expect(failed.stdout).toContain(`${requiredChecks[2]?.name}: failure`);

      const moved = await runAgainst({ pullHead: "f".repeat(40), runs: allGreen() });
      expect(moved.status).toBe(1);
      expect(moved.stdout).toContain("newer head");
    },
  );

  test("it refuses to run without its arguments and its token", () => {
    const run = spawnSync(process.execPath, [script], {
      encoding: "utf8",
      env: { PATH: process.env.PATH ?? "" },
    });

    expect(run.status).toBe(2);
    expect(run.stderr).toContain("usage:");
  });
});
