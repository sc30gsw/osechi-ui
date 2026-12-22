import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { join } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import {
  type GateInput,
  type StatusReading,
  evaluateGate,
  gateDeadline,
  gateName,
  gatedChecks,
  hashLength,
  outsideTheGate,
  parseStatusDescription,
  pollInterval,
  readGateInput,
  referenceCoverage,
  requiredChecks,
  rulesetChecks,
  statusDescription,
  waitForGate,
} from "#/scripts/gate.ts";
import { githubRest } from "#/scripts/github-api.ts";
import { onEveryPullRequest, triggerProblems } from "#/tests/support/triggers.ts";
import {
  type Workflow,
  catalogVitePlus,
  vitePlusVersionProblems,
  workflowAt,
} from "#/tests/support/workflows.ts";
import { repositoryRoot, workflowFiles } from "#/tests/support/workspace.ts";

const head = "a".repeat(40);
const manifest = "b".repeat(64);
const inventory = "c".repeat(64);

function allGreen(): Record<string, string> {
  return Object.fromEntries(gatedChecks.map(({ name }) => [name, "success"]));
}

function input(change: Partial<GateInput> = {}): GateInput {
  return {
    head,
    needs: allGreen(),
    statuses: [],
    manifestHash: manifest,
    referenceRequired: false,
    ...change,
  };
}

const firstGated = gatedChecks[0]?.name ?? "";

function coverage(description: string, state = "success"): StatusReading {
  return { context: referenceCoverage.context, state, description };
}

const rightDescription = statusDescription(head, manifest, inventory);

describe("what each gated check must be for the gate to pass", () => {
  test(
    "the gate passes only when every job it needs has ended with success, and names each that has not",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    () => {
      expect(evaluateGate(input()).verdict).toBe("pass");

      for (const { name } of gatedChecks) {
        for (const result of ["failure", "cancelled", "skipped"]) {
          const reading = evaluateGate(input({ needs: { ...allGreen(), [name]: result } }));
          expect(reading.verdict, `${name} ${result}`).toBe("fail");
          expect(reading.lines.join("\n"), `${name} ${result}`).toContain(`${name}: ${result}`);
        }
        const { [name]: left, ...others } = allGreen();
        expect(left).toBe("success");
        const reading = evaluateGate(input({ needs: others }));
        expect(reading.verdict, `${name} missing`).toBe("fail");
        expect(reading.lines.join("\n"), `${name} missing`).toContain(`${name}: the gate job`);
      }
    },
  );

  test(
    "a check that the ruleset requires itself never holds or turns the gate red, so a queue behind verify leaves the gate green",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    () => {
      expect(rulesetChecks).toEqual(["verify", "fails-first", "newest-releases", "text"]);
      expect(gatedChecks.map(({ name }) => name)).toEqual([
        "duplicate",
        "fallow",
        "fixes-carry-tests",
      ]);
      for (const name of rulesetChecks) {
        expect(evaluateGate(input({ needs: { ...allGreen(), [name]: "failure" } })).verdict).toBe(
          "pass",
        );
      }
      expect(
        evaluateGate(input({ needs: allGreen() })).lines.some((line) => line.includes("verify")),
      ).toBe(false);
    },
  );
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
    },
  );

  test("a required status does not excuse a red check, and a green status does not excuse a job that is not in needs", () => {
    const failing = { ...allGreen(), [firstGated]: "failure" };

    expect(
      evaluateGate(
        input({
          referenceRequired: true,
          statuses: [coverage(rightDescription)],
          needs: failing,
        }),
      ).verdict,
    ).toBe("fail");
    expect(
      evaluateGate(
        input({ referenceRequired: true, statuses: [coverage(rightDescription)], needs: {} }),
      ).verdict,
    ).toBe("fail");
    expect(
      evaluateGate(
        input({ referenceRequired: true, statuses: [coverage(rightDescription, "pending")] }),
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

  const pending = input({
    referenceRequired: true,
    statuses: [coverage(rightDescription, "pending")],
  });
  const posted = input({ referenceRequired: true, statuses: [coverage(rightDescription)] });

  test(
    "with nothing to wait for it reads once, and with a status that is still pending it reads again after a minute",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    async () => {
      const once = reader([input()]);
      expect((await waitForGate(once.reader)).verdict).toBe("pass");
      expect(once.slept).toEqual([]);

      const waiting = reader([pending, pending, posted]);

      expect((await waitForGate(waiting.reader)).verdict).toBe("pass");
      expect(waiting.slept).toEqual([pollInterval, pollInterval]);

      const failing = reader([
        input({ needs: { ...allGreen(), [firstGated]: "failure" } }),
        input(),
      ]);
      expect((await waitForGate(failing.reader)).verdict).toBe("fail");
      expect(failing.reads()).toBe(1);
    },
  );

  test(
    "a passing gate ends with a line that names what passed, the reference-coverage status included when it is required",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    async () => {
      expect((await waitForGate(reader([input()]).reader)).lines.at(-1)).toBe(
        `gate: every gated check passed on ${head}.`,
      );
      expect((await waitForGate(reader([posted]).reader)).lines.at(-1)).toBe(
        `gate: every gated check and ${referenceCoverage.context} passed on ${head}.`,
      );
    },
  );

  test(
    "a status that never arrives turns the gate red at the deadline and names it, so nothing merges unproven",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    async () => {
      const never = reader([input({ referenceRequired: true, statuses: [] })]);
      const reading = await waitForGate(never.reader);

      expect(reading.verdict).toBe("fail");
      expect(reading.lines.join("\n")).toContain(`${referenceCoverage.context}: no status`);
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

  test(
    "a reading that finds a newer head stops the old head's gate",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    async () => {
      const moved = reader(["superseded"]);

      expect((await waitForGate(moved.reader)).verdict).toBe("fail");
      expect(moved.slept).toEqual([]);
    },
  );
});

describe("reading the reference-coverage status from GitHub", () => {
  const manifestBytes = '{"contracts":[]}\n';

  async function readAgainst(
    answers: Record<string, { status: number; body: string; etag?: string }>,
    required = true,
  ) {
    const asked: string[] = [];
    const server = createServer((request, response) => {
      const path = request.url ?? "";
      asked.push(`${request.headers["if-none-match"] === undefined ? "" : "again "}${path}`);
      const answer = answers[path] ?? { status: 404, body: "{}" };
      const unchanged =
        answer.etag !== undefined && request.headers["if-none-match"] === answer.etag;
      response.statusCode = unchanged ? 304 : answer.status;
      if (answer.etag !== undefined) response.setHeader("etag", answer.etag);
      response.end(unchanged ? "" : answer.body);
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    const port = typeof address === "object" && address !== null ? address.port : 0;
    const github = githubRest({
      api: `http://127.0.0.1:${port}`,
      token: "token",
      repository: "owner/repo",
    });
    const read = () =>
      readGateInput(github, { pullRequest: "7", head, needs: allGreen(), required });
    try {
      return { first: await read(), second: await read(), asked };
    } finally {
      server.close();
    }
  }

  const pull = { status: 200, body: JSON.stringify({ head: { sha: head } }) };
  const statusPath = `/repos/owner/repo/commits/${head}/status?per_page=100`;
  const manifestPath = `/repos/owner/repo/contents/${referenceCoverage.manifest}?ref=${head}`;

  test(
    "when required, it reads the head, the status and the manifest's bytes, asks again with the ETag it got, and the gate passes on a status that names them",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    async () => {
      const hash = createHash("sha256").update(manifestBytes).digest("hex");
      const { first, second, asked } = await readAgainst({
        "/repos/owner/repo/pulls/7": pull,
        [statusPath]: {
          status: 200,
          etag: '"s1"',
          body: JSON.stringify({
            statuses: [
              {
                context: referenceCoverage.context,
                state: "success",
                description: statusDescription(head, hash, inventory),
              },
            ],
          }),
        },
        [manifestPath]: { status: 200, body: manifestBytes },
      });

      expect(first).toEqual(second);
      expect(first !== "superseded" && first.manifestHash).toBe(hash);
      expect(first !== "superseded" && evaluateGate(first).verdict).toBe("pass");
      expect(asked).toContain(`again ${statusPath}`);
    },
  );

  test(
    "when required, a newer head supersedes the read, and a manifest missing at the head fails the gate",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    async () => {
      const moved = await readAgainst({
        "/repos/owner/repo/pulls/7": {
          status: 200,
          body: JSON.stringify({ head: { sha: "d".repeat(40) } }),
        },
      });
      expect(moved.first).toBe("superseded");

      const missing = await readAgainst({
        "/repos/owner/repo/pulls/7": pull,
        [statusPath]: {
          status: 200,
          body: JSON.stringify({
            statuses: [
              {
                context: referenceCoverage.context,
                state: "success",
                description: rightDescription,
              },
            ],
          }),
        },
      });
      expect(missing.first !== "superseded" && missing.first.manifestHash).toBeUndefined();
      expect(missing.first !== "superseded" && evaluateGate(missing.first).verdict).toBe("fail");
    },
  );

  test("while not required, it reads nothing from GitHub", async () => {
    const { first, asked } = await readAgainst({}, false);

    expect(first !== "superseded" && evaluateGate(first).verdict).toBe("pass");
    expect(asked).toEqual([]);
  });
});

const gateWorkflow = ".github/workflows/pull-request.yml";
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
    "the gate is a job named gate of the workflow that holds the checks it gates, needs exactly those, runs whatever they ended with, and reads only",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    () => {
      const workflow = workflowAt(gateWorkflow);
      const job = workflow.jobs?.[gateName];

      expect(workflowFiles).not.toContain(".github/workflows/gate.yml");
      expect(triggerProblems(workflow.on, onEveryPullRequest)).toEqual([]);
      expect(gatedChecks.map(({ workflow: file }) => file)).toEqual(
        gatedChecks.map(() => gateWorkflow),
      );
      expect(neededBy(workflow, gateName).sort()).toEqual(
        gatedChecks.map(({ name }) => name).sort(),
      );
      expect(job?.if).toBe("${{ always() }}");
      expect(job?.permissions).toEqual({ contents: "read", statuses: "read" });
      expect(Number(job?.["timeout-minutes"]) * 60_000).toBeGreaterThan(gateDeadline);
      expect(Object.keys(job ?? {}).sort()).toEqual(
        ["if", "needs", "permissions", "runs-on", "steps", "timeout-minutes"].sort(),
      );
      const [checkout, setup, run, ...rest] = job?.steps ?? [];
      expect(rest).toEqual([]);
      expect(Object.keys(checkout ?? {}).sort()).toEqual(["uses", "with"]);
      expect(Object.keys(setup ?? {}).sort()).toEqual(["uses", "with"]);
      expect(Object.keys(run ?? {}).sort()).toEqual(["env", "run"]);
      expect(checkout?.uses?.startsWith("actions/checkout@")).toBe(true);
      expect(checkout?.with).toEqual({
        ref: "${{ github.event.pull_request.base.sha }}",
        "fetch-depth": 0,
        "persist-credentials": false,
      });
      expect(setup?.uses?.startsWith("voidzero-dev/setup-vp@")).toBe(true);
      expect(setup?.with).toEqual({
        version: catalogVitePlus(),
        "node-version-file": "package.json",
        cache: true,
      });
      expect(vitePlusVersionProblems({ jobs: { [gateName]: { steps: [setup ?? {}] } } })).toEqual(
        [],
      );
      expect(run?.run).toBe(gateStep);
      expect(run?.env).toEqual({
        GITHUB_TOKEN: "${{ github.token }}",
        NEEDS: "${{ toJSON(needs) }}",
        PULL_REQUEST: "${{ github.event.pull_request.number }}",
        PULL_REQUEST_HEAD: "${{ github.event.pull_request.head.sha }}",
      });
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

describe("check-gate.ts", () => {
  const script = join(repositoryRoot, "scripts/check-gate.ts");

  function runWith(needs: Record<string, string>) {
    const results = Object.fromEntries(
      Object.entries(needs).map(([name, result]) => [name, { result, outputs: {} }]),
    );
    return spawnSync(process.execPath, [script, "7", head], {
      encoding: "utf8",
      env: {
        ...process.env,
        GITHUB_TOKEN: "token",
        GITHUB_REPOSITORY: "owner/repo",
        GITHUB_API_URL: "http://127.0.0.1:1",
        NEEDS: JSON.stringify(results),
      },
    });
  }

  test(
    "it exits 0 when every job it needs succeeded and 1 when one did not, naming it, without reading the API",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    () => {
      const green = runWith(allGreen());
      expect(green.status).toBe(0);
      expect(green.stdout).toContain(`gate: every gated check passed on ${head}.`);

      const failed = runWith({ ...allGreen(), [firstGated]: "failure" });
      expect(failed.status).toBe(1);
      expect(failed.stdout).toContain(`${firstGated}: failure`);

      const skipped = runWith({ ...allGreen(), [firstGated]: "skipped" });
      expect(skipped.status).toBe(1);

      const left = runWith({});
      expect(left.status).toBe(1);
    },
  );

  test(
    "a NEEDS that is not toJSON(needs) ends the script at once, without a wait",
    { tags: ["rule:pull-request-gate-requires-checks"] },
    () => {
      for (const needs of ["not json", '{"fallow":{"outputs":{}}}']) {
        const run = spawnSync(process.execPath, [script, "7", head], {
          encoding: "utf8",
          timeout: 20_000,
          env: {
            ...process.env,
            GITHUB_TOKEN: "token",
            GITHUB_REPOSITORY: "owner/repo",
            GITHUB_API_URL: "http://127.0.0.1:1",
            NEEDS: needs,
          },
        });
        expect(run.status, needs).toBe(2);
        expect(run.stderr).toContain("NEEDS is not toJSON(needs)");
      }
    },
  );

  test("it refuses to run without its arguments, its token and the needs", () => {
    const run = spawnSync(process.execPath, [script], {
      encoding: "utf8",
      env: { PATH: process.env.PATH ?? "" },
    });

    expect(run.status).toBe(2);
    expect(run.stderr).toContain("usage:");
  });
});
