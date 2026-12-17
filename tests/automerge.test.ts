import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { join } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import {
  type AutomergeInput,
  automergeLabel,
  automergeRefusals,
  protectedFilesOf,
  protectedPaths,
  requiredContextsOf,
} from "#/scripts/automerge.ts";
import { gateName } from "#/scripts/gate.ts";
import { workflowAt } from "#/tests/support/workflows.ts";
import { repositoryRoot, trackedFiles, workflowFiles } from "#/tests/support/workspace.ts";

const automergeWorkflow = ".github/workflows/automerge.yml";
const script = join(repositoryRoot, "scripts/enable-automerge.ts");

function input(change: Partial<AutomergeInput> = {}): AutomergeInput {
  return {
    pull: {
      state: "open",
      draft: false,
      baseRef: "main",
      baseRepository: "owner/repo",
      headRepository: "owner/repo",
    },
    defaultBranch: "main",
    requiredContexts: ["verify", gateName],
    files: ["packages/core/src/Button.tsx"],
    ...change,
  };
}

const rulesetWithGate = [
  { type: "deletion" },
  {
    type: "required_status_checks",
    parameters: { required_status_checks: [{ context: "verify" }, { context: gateName }] },
  },
];

describe("when auto-merge may be turned on", () => {
  test(
    "a labelled pull request is accepted only when it is open, ready, on the default branch, from this repository, guarded by a ruleset that requires the gate, and leaves the gate and this workflow alone",
    { tags: ["rule:automerge-label-enables-merge"] },
    () => {
      expect(automergeRefusals(input())).toEqual([]);

      const pull = input().pull;
      const cases: [string, AutomergeInput, string][] = [
        ["closed", input({ pull: { ...pull, state: "closed" } }), "closed, not open"],
        ["a draft", input({ pull: { ...pull, draft: true } }), "draft"],
        [
          "a stacked pull request",
          input({ pull: { ...pull, baseRef: "claude/parent" } }),
          "claude/parent",
        ],
        [
          "a fork",
          input({ pull: { ...pull, headRepository: "other/repo" } }),
          "another repository",
        ],
        [
          "no gate in the ruleset",
          input({ requiredContexts: ["verify"] }),
          "does not require the gate",
        ],
        ["no ruleset at all", input({ requiredContexts: [] }), "does not require the gate"],
        [
          "an edit of the workflow",
          input({ files: [automergeWorkflow] }),
          `changes ${automergeWorkflow}`,
        ],
        [
          "an edit of the gate script",
          input({ files: ["README.md", "scripts/gate.ts"] }),
          "changes scripts/gate.ts",
        ],
        [
          "a rename out of a protected path",
          input({ files: ["scripts/check-gate.ts", "scripts/old-name.ts"] }),
          "changes scripts/check-gate.ts",
        ],
      ];
      for (const [what, given, reason] of cases) {
        const refusals = automergeRefusals(given);
        expect(refusals.length, what).toBeGreaterThan(0);
        expect(refusals.join("\n"), what).toContain(reason);
      }
    },
  );

  test("every protected path names a tracked file or folder, so a rename of the gate cannot leave it unguarded", () => {
    const tracked = trackedFiles();
    for (const path of protectedPaths) {
      expect(
        tracked.some((file) => (path.endsWith("/") ? file.startsWith(path) : file === path)),
        path,
      ).toBe(true);
    }
    expect(
      protectedFilesOf([".github/workflows/ci.yml", "scripts/gate.tsx", "docs/.github/x"]),
    ).toEqual([".github/workflows/ci.yml"]);
  });

  test("the required checks of a branch are read from the rules the API lists for it", () => {
    expect(requiredContextsOf(rulesetWithGate)).toEqual(["verify", gateName]);
    expect(requiredContextsOf([])).toEqual([]);
    expect(requiredContextsOf({ message: "Not Found" })).toEqual([]);
    expect(requiredContextsOf([{ type: "required_status_checks" }, null, "x"])).toEqual([]);
  });
});

describe("the automerge workflow", () => {
  test(
    "it is the only workflow on pull_request_target, runs only for the automerge label, writes only contents and pull requests in one job, and runs the script from the base branch's checkout",
    { tags: ["rule:automerge-label-enables-merge"] },
    () => {
      const workflow = workflowAt(automergeWorkflow);
      const job = workflow.jobs?.automerge;

      expect(
        workflowFiles.filter((file) =>
          JSON.stringify(workflowAt(file).on).includes("pull_request_target"),
        ),
      ).toEqual([automergeWorkflow]);
      expect(workflow.on).toEqual({ pull_request_target: { types: ["labeled", "unlabeled"] } });
      expect(workflow.permissions).toEqual({ contents: "read" });
      expect(Object.keys(workflow.jobs ?? {})).toEqual(["automerge"]);
      expect(job?.permissions).toEqual({ contents: "write", "pull-requests": "write" });
      expect(job?.if).toBe(`\${{ github.event.label.name == '${automergeLabel}' }}`);
      const [checkout, , run, ...rest] = job?.steps ?? [];
      expect(rest).toEqual([]);
      expect(checkout?.uses?.startsWith("actions/checkout@")).toBe(true);
      expect(checkout?.with).toEqual({ "persist-credentials": false });
      expect(run?.run).toBe(
        'node scripts/enable-automerge.ts "$PULL_REQUEST_ACTION" "$PULL_REQUEST"',
      );
      expect(JSON.stringify(workflow)).not.toContain("head.sha");
      expect(JSON.stringify(workflow)).not.toContain("head.ref");
    },
  );
});

describe("enable-automerge.ts against a stand-in for the API", () => {
  type Call = { method: string; path: string; body: string };

  async function runAgainst(
    action: "labeled" | "unlabeled",
    answers: { pull?: object; rules?: unknown; files?: string[] } = {},
  ): Promise<{ status: number | null; calls: Call[]; stdout: string; stderr: string }> {
    const calls: Call[] = [];
    const server = createServer((request, response) => {
      let body = "";
      request.on("data", (chunk) => {
        body += String(chunk);
      });
      request.on("end", () => {
        const path = new URL(request.url ?? "/", "http://stand-in").pathname;
        calls.push({ method: request.method ?? "", path, body });
        response.setHeader("content-type", "application/json");
        if (path === "/repos/owner/repo/pulls/7") {
          response.end(
            JSON.stringify({
              node_id: "PR_node",
              state: "open",
              draft: false,
              base: { ref: "main", repo: { full_name: "owner/repo" } },
              head: { repo: { full_name: "owner/repo" } },
              ...answers.pull,
            }),
          );
        } else if (path === "/repos/owner/repo") {
          response.end(JSON.stringify({ default_branch: "main" }));
        } else if (path === "/repos/owner/repo/rules/branches/main") {
          response.end(JSON.stringify(answers.rules ?? rulesetWithGate));
        } else if (path === "/repos/owner/repo/pulls/7/files") {
          response.end(
            JSON.stringify(
              (answers.files ?? ["packages/core/src/Button.tsx"]).map((filename) => ({ filename })),
            ),
          );
        } else if (path === "/repos/owner/repo/issues/7/labels/automerge") {
          response.statusCode = 200;
          response.end("[]");
        } else if (path === "/graphql") response.end(JSON.stringify({ data: {} }));
        else {
          response.statusCode = 404;
          response.end("{}");
        }
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    const port = typeof address === "object" && address !== null ? address.port : 0;
    try {
      return await new Promise((resolve) => {
        const child = spawn(process.execPath, [script, action, "7"], {
          env: {
            ...process.env,
            GITHUB_TOKEN: "token",
            GITHUB_REPOSITORY: "owner/repo",
            GITHUB_API_URL: `http://127.0.0.1:${port}`,
          },
        });
        let stdout = "";
        let stderr = "";
        child.stdout.on("data", (chunk) => {
          stdout += String(chunk);
        });
        child.stderr.on("data", (chunk) => {
          stderr += String(chunk);
        });
        child.on("close", (status) => resolve({ status, calls, stdout, stderr }));
      });
    } finally {
      server.close();
    }
  }

  const enabled = (calls: Call[]) =>
    calls.filter(
      (call) => call.path === "/graphql" && call.body.includes("enablePullRequestAutoMerge"),
    );
  const labelRemoved = (calls: Call[]) =>
    calls.some((call) => call.method === "DELETE" && call.path.endsWith("/labels/automerge"));

  test(
    "an accepted pull request gets auto-merge with a merge commit, and a refused one gets no mutation, loses its label and fails the job with each reason",
    { tags: ["rule:automerge-label-enables-merge"] },
    async () => {
      const accepted = await runAgainst("labeled");
      expect(accepted.status).toBe(0);
      expect(enabled(accepted.calls)).toHaveLength(1);
      expect(enabled(accepted.calls)[0]?.body).toContain("MERGE");
      expect(enabled(accepted.calls)[0]?.body).toContain("PR_node");
      expect(labelRemoved(accepted.calls)).toBe(false);

      const noGate = await runAgainst("labeled", {
        rules: [
          {
            type: "required_status_checks",
            parameters: { required_status_checks: [{ context: "verify" }] },
          },
        ],
      });
      expect(noGate.status).toBe(1);
      expect(enabled(noGate.calls)).toEqual([]);
      expect(labelRemoved(noGate.calls)).toBe(true);
      expect(noGate.stderr).toContain("does not require the gate");

      const edited = await runAgainst("labeled", { files: [".github/workflows/gate.yml"] });
      expect(edited.status).toBe(1);
      expect(enabled(edited.calls)).toEqual([]);
      expect(edited.stderr).toContain("owner merges it by hand");

      const draft = await runAgainst("labeled", { pull: { draft: true } });
      expect(draft.status).toBe(1);
      expect(enabled(draft.calls)).toEqual([]);
    },
  );

  test("removing the label turns auto-merge off", async () => {
    const run = await runAgainst("unlabeled");

    expect(run.status).toBe(0);
    expect(
      run.calls.filter(
        (call) => call.path === "/graphql" && call.body.includes("disablePullRequestAutoMerge"),
      ),
    ).toHaveLength(1);
    expect(enabled(run.calls)).toEqual([]);
  });

  test("it refuses to run without its arguments and its token", async () => {
    const run = await new Promise<{ status: number | null; stderr: string }>((resolve) => {
      const child = spawn(process.execPath, [script], { env: { PATH: process.env.PATH ?? "" } });
      let stderr = "";
      child.stderr.on("data", (chunk) => {
        stderr += String(chunk);
      });
      child.on("close", (status) => resolve({ status, stderr }));
    });

    expect(run.status).toBe(2);
    expect(run.stderr).toContain("usage:");
  });
});
