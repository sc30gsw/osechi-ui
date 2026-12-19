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
  gateCheckRun,
  gateName,
  hashLength,
  outsideTheGate,
  parseStatusDescription,
  readAttempts,
  readDelay,
  referenceCoverage,
  requiredChecks,
  retrying,
  statusDescription,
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

      for (const { name } of requiredChecks) {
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

  test("a later run of a check decides, so a re-run that passes clears an earlier failure", () => {
    const [first, ...others] = allGreen();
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
    const [first, second, ...others] = allGreen();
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
    const failing = allGreen().map((reading, index) =>
      index === 0 ? { ...reading, conclusion: "failure" } : reading,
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

describe("what the gate posts and how it reads again after a failed read", () => {
  test(
    "a decided gate posts a completed check run named gate, and a gate that still waits posts one that is not complete, so a queued check never turns it red",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    () => {
      const queued = allGreen().map((reading, index) =>
        index === 0 ? { ...reading, status: "queued", conclusion: null } : reading,
      );
      const waiting = gateCheckRun(head, evaluateGate(input({ checkRuns: queued })));
      expect(waiting).toMatchObject({ name: gateName, head_sha: head, status: "in_progress" });
      expect(waiting.conclusion).toBeUndefined();
      expect(waiting.output.summary).toContain(`${requiredChecks[0]?.name}: queued.`);

      const passed = gateCheckRun(head, evaluateGate(input()));
      expect(passed).toMatchObject({ status: "completed", conclusion: "success" });

      const failed = gateCheckRun(
        head,
        evaluateGate(input({ checkRuns: [run("verify", "failure"), ...allGreen().slice(1)] })),
      );
      expect(failed).toMatchObject({ status: "completed", conclusion: "failure" });
      expect(failed.output.summary).toContain("verify: failure");
    },
  );

  test("a read that fails is tried again after a pause, and one that never succeeds ends in the error", async () => {
    const slept: number[] = [];
    const sleep = async (milliseconds: number) => {
      slept.push(milliseconds);
    };
    let attempts = 0;
    const flaky = async () => {
      attempts += 1;
      if (attempts < readAttempts) throw new Error("GET answered 502");
      return "read";
    };
    expect(await retrying(flaky, sleep)).toBe("read");
    expect(slept).toEqual(Array.from({ length: readAttempts - 1 }, () => readDelay));

    await expect(
      retrying(async () => {
        throw new Error("GET answered 502");
      }, sleep),
    ).rejects.toThrow("GET answered 502");
  });
});

const gateWorkflow = ".github/workflows/gate.yml";
const gateJob = "post-gate";
const gateStep = 'node scripts/check-gate.ts "$GATE_HEAD"';

function jobsOf(workflow: Workflow): string[] {
  return Object.keys(workflow.jobs ?? {});
}

function neededBy(workflow: Workflow, name: string): string[] {
  const needs = workflow.jobs?.[name]?.needs;
  return Array.isArray(needs) ? needs.map(String) : typeof needs === "string" ? [needs] : [];
}

function workflowNamesOf(files: readonly string[]): string[] {
  return [...new Set(files.map((file) => String(workflowAt(file).name)))].sort();
}

describe("the gate workflow and the checks it names", () => {
  test(
    "the gate workflow takes no runner while a check waits: it runs when a workflow of a required check completes, and for the reference-coverage status, and posts the gate check run with the one write it needs",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    () => {
      const workflow = workflowAt(gateWorkflow);
      const on = workflow.on as Record<string, { workflows?: string[]; types?: string[] }>;

      expect(jobsOf(workflow)).toEqual([gateJob]);
      expect(Object.keys(on).sort()).toEqual(["status", "workflow_run"]);
      expect(on.workflow_run?.types).toEqual(["completed"]);
      expect([...(on.workflow_run?.workflows ?? [])].sort()).toEqual(
        workflowNamesOf(requiredChecks.map(({ workflow: file }) => file)),
      );
      expect(workflow.permissions).toEqual({ contents: "read", checks: "write", statuses: "read" });
      const job = workflow.jobs?.[gateJob];
      expect(job?.if).toBe(
        "${{ github.event.workflow_run.event == 'pull_request' || github.event.context == 'reference-coverage' }}",
      );
      expect(job?.concurrency).toEqual({
        group: "gate-${{ github.event.workflow_run.head_sha || github.event.sha }}",
        "cancel-in-progress": false,
      });
      expect(
        gateJobProblems(workflow, gateJob, gateStep, {
          writes: ["checks: write"],
          jobKeys: ["if", "concurrency"],
          env: {
            GITHUB_TOKEN: "${{ github.token }}",
            GATE_HEAD: "${{ github.event.workflow_run.head_sha || github.event.sha }}",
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

  type Posted = { path: string; body: Record<string, unknown> };

  async function runAgainst(answers: {
    runs: CheckRunReading[];
    checkRunStatus?: number;
  }): Promise<{ status: number | null; stdout: string; posted: Posted[] }> {
    const posted: Posted[] = [];
    const server: Server = createServer((request, response) => {
      const path = new URL(request.url ?? "/", "http://stand-in").pathname;
      response.setHeader("content-type", "application/json");
      if (request.method === "POST") {
        let body = "";
        request.on("data", (chunk) => {
          body += String(chunk);
        });
        request.on("end", () => {
          posted.push({ path, body: JSON.parse(body) as Record<string, unknown> });
          response.statusCode = answers.checkRunStatus ?? 201;
          response.end("{}");
        });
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
        const child = spawn(process.execPath, [script, head], {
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
        child.on("close", (status) => resolve({ status, stdout, posted }));
      });
    } finally {
      server.close();
    }
  }

  test(
    "it posts success when every required check succeeded, failure when one failed, and a check run that is not complete when one is still queued",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    async () => {
      const green = await runAgainst({ runs: allGreen() });
      expect(green.status).toBe(0);
      expect(green.posted).toHaveLength(1);
      expect(green.posted[0]?.path).toBe("/repos/owner/repo/check-runs");
      expect(green.posted[0]?.body).toMatchObject({
        name: gateName,
        head_sha: head,
        status: "completed",
        conclusion: "success",
      });

      const failed = await runAgainst({
        runs: allGreen().map((reading, index) =>
          index === 2 ? { ...reading, conclusion: "failure" } : reading,
        ),
      });
      expect(failed.status).toBe(0);
      expect(failed.posted[0]?.body).toMatchObject({ status: "completed", conclusion: "failure" });
      expect(JSON.stringify(failed.posted[0]?.body)).toContain(
        `${requiredChecks[2]?.name}: failure`,
      );

      const queued = await runAgainst({
        runs: allGreen().map((reading, index) =>
          index === 0 ? { ...reading, status: "queued", conclusion: null } : reading,
        ),
      });
      expect(queued.status).toBe(0);
      expect(queued.posted).toHaveLength(1);
      expect(queued.posted[0]?.body).toMatchObject({ status: "in_progress" });
      expect(queued.posted[0]?.body).not.toHaveProperty("conclusion");
    },
  );

  test("it exits non-zero when the check run cannot be posted, so no green is claimed", async () => {
    const refused = await runAgainst({ runs: allGreen(), checkRunStatus: 403 });
    expect(refused.status).not.toBe(0);
  }, 30_000);

  test("it refuses to run without its argument and its token", () => {
    const run = spawnSync(process.execPath, [script], {
      encoding: "utf8",
      env: { PATH: process.env.PATH ?? "" },
    });

    expect(run.status).toBe(2);
    expect(run.stderr).toContain("usage:");
  });
});
