import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { join, relative } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import {
  type AutomergeInput,
  automergeLabel,
  automergeRefusals,
  githubActionsApp,
  protectedFilesOf,
  protectedPaths,
  requiredChecksOf,
} from "#/scripts/automerge.ts";
import { importClosure } from "#/scripts/import-closure.ts";
import { gateName, rulesetChecks } from "#/scripts/gate.ts";
import { workflowAt } from "#/tests/support/workflows.ts";
import { repositoryRoot, trackedFiles, workflowFiles } from "#/tests/support/workspace.ts";

const automergeWorkflow = ".github/workflows/automerge.yml";
const script = join(repositoryRoot, "scripts/enable-automerge.ts");

function requiredFromActions(contexts: readonly string[]) {
  return contexts.map((context) => ({ context, integrationId: githubActionsApp }));
}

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
    requiredChecks: requiredFromActions([...rulesetChecks, gateName]),
    files: ["packages/core/src/Button.tsx"],
    ...change,
  };
}

const rulesetWithGate = [
  { type: "deletion" },
  {
    type: "required_status_checks",
    parameters: {
      required_status_checks: [...rulesetChecks, gateName].map((context) => ({
        context,
        integration_id: githubActionsApp,
      })),
    },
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
          input({ requiredChecks: requiredFromActions(["verify"]) }),
          "does not require the gate",
        ],
        ["no ruleset at all", input({ requiredChecks: [] }), "does not require the gate"],
        [
          "a ruleset that leaves out a check the gate does not hold",
          input({ requiredChecks: requiredFromActions([gateName]) }),
          "does not require the verify check",
        ],
        [
          "a gate that any app may report",
          input({
            requiredChecks: [
              ...requiredFromActions(rulesetChecks),
              { context: gateName, integrationId: undefined },
            ],
          }),
          `requires the ${gateName} check from any app`,
        ],
        [
          "a check of the ruleset that another app reports",
          input({
            requiredChecks: [
              ...requiredFromActions([gateName, ...rulesetChecks.slice(1)]),
              { context: rulesetChecks[0] ?? "", integrationId: 1 },
            ],
          }),
          `requires the ${rulesetChecks[0]} check from app 1`,
        ],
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

  test(
    "every module that enable-automerge.ts and check-gate.ts load is a protected path, so a pull request cannot loosen either and merge itself",
    { tags: ["rule:automerge-label-enables-merge"] },
    () => {
      const loaded = importClosure(
        ["scripts/enable-automerge.ts", "scripts/check-gate.ts"].map((file) =>
          join(repositoryRoot, file),
        ),
      ).map((file) => relative(repositoryRoot, file));

      expect(loaded).toContain("scripts/github-api.ts");
      expect(loaded.filter((file) => protectedFilesOf([file]).length === 0)).toEqual([]);
    },
  );

  test("the required checks of a branch are read from the rules the API lists for it", () => {
    expect(requiredChecksOf(rulesetWithGate)).toEqual(
      requiredFromActions([...rulesetChecks, gateName]),
    );
    expect(requiredChecksOf([])).toEqual([]);
    expect(requiredChecksOf({ message: "Not Found" })).toEqual([]);
    expect(requiredChecksOf([{ type: "required_status_checks" }, null, "x"])).toEqual([]);
  });
});

describe("the automerge workflow", () => {
  test(
    "it is the only workflow on pull_request_target, runs for the automerge label and for a push or an edit of an open pull request that carries it, gives its one job a read-only token and the AUTOMERGE_TOKEN secret to write with, and runs the script from the base branch's checkout",
    { tags: ["rule:automerge-label-enables-merge", "rule:workflow-job-push-repository"] },
    () => {
      const workflow = workflowAt(automergeWorkflow);
      const job = workflow.jobs?.automerge;

      expect(
        workflowFiles.filter((file) =>
          JSON.stringify(workflowAt(file).on).includes("pull_request_target"),
        ),
      ).toEqual([automergeWorkflow]);
      expect(workflow.on).toEqual({
        pull_request_target: { types: ["labeled", "unlabeled", "synchronize", "edited"] },
      });
      expect(workflow.permissions).toEqual({ contents: "read" });
      expect(Object.keys(workflow.jobs ?? {})).toEqual(["automerge"]);
      expect(job?.permissions).toBeUndefined();
      expect(job?.if).toBe(
        `\${{ github.event.label.name == '${automergeLabel}' || (contains(fromJSON('["synchronize","edited"]'), github.event.action) && contains(github.event.pull_request.labels.*.name, '${automergeLabel}') && github.event.pull_request.state == 'open') }}`,
      );
      const [checkout, setup, run, ...rest] = job?.steps ?? [];
      expect(rest).toEqual([]);
      expect(workflow.env).toBeUndefined();
      expect(job?.env).toBeUndefined();
      expect(JSON.stringify(setup)).not.toContain("secrets.");
      expect(checkout?.uses?.startsWith("actions/checkout@")).toBe(true);
      expect(checkout?.with).toEqual({ "persist-credentials": false });
      expect(run?.run).toBe(
        'node scripts/enable-automerge.ts "$PULL_REQUEST_ACTION" "$PULL_REQUEST"',
      );
      expect(run?.env).toEqual({
        GITHUB_TOKEN: "${{ secrets.AUTOMERGE_TOKEN }}",
        PULL_REQUEST_ACTION: "${{ github.event.action }}",
        PULL_REQUEST: "${{ github.event.pull_request.number }}",
      });
      expect(JSON.stringify(workflow)).not.toContain("head.sha");
      expect(JSON.stringify(workflow)).not.toContain("head.ref");
    },
  );
});

type Answers = {
  pull?: object;
  rules?: unknown;
  files?: string[];
  filePages?: string[][];
  graphql?: "errors" | "unavailable";
  merge?: "refused";
};

function answerTo(
  path: string,
  answers: Answers,
  page: number,
): { status: number; body: unknown; nextPage?: number } {
  const pull = {
    node_id: "PR_node",
    auto_merge: null,
    mergeable_state: "blocked",
    state: "open",
    draft: false,
    base: { ref: "main", repo: { full_name: "owner/repo" } },
    head: { sha: "a".repeat(40), repo: { full_name: "owner/repo" } },
    ...answers.pull,
  };
  const graphql =
    answers.graphql === "errors"
      ? { errors: [{ message: "Pull request is not mergeable" }] }
      : { data: {} };
  const filePages = answers.filePages ?? [answers.files ?? ["packages/core/src/Button.tsx"]];
  const files = (filePages[page - 1] ?? []).map((filename) => ({ filename }));
  const known: Record<string, { status: number; body: unknown; nextPage?: number }> = {
    "/repos/owner/repo/pulls/7": { status: 200, body: pull },
    "/repos/owner/repo": { status: 200, body: { default_branch: "main" } },
    "/repos/owner/repo/rules/branches/main": {
      status: 200,
      body: answers.rules ?? rulesetWithGate,
    },
    "/repos/owner/repo/pulls/7/files": {
      status: 200,
      body: files,
      ...(page < filePages.length ? { nextPage: page + 1 } : {}),
    },
    "/repos/owner/repo/issues/7/labels/automerge": { status: 200, body: [] },
    "/repos/owner/repo/pulls/7/update-branch": { status: 202, body: {} },
    "/repos/owner/repo/pulls/7/merge": {
      status: answers.merge === "refused" ? 409 : 200,
      body: {},
    },
    "/graphql": { status: answers.graphql === "unavailable" ? 502 : 200, body: graphql },
  };
  return known[path] ?? { status: 404, body: {} };
}

describe("enable-automerge.ts against a stand-in for the API", () => {
  type Call = { method: string; path: string; body: string };

  async function runAgainst(
    action: "labeled" | "unlabeled" | "synchronize" | "edited",
    answers: Answers = {},
  ): Promise<{ status: number | null; calls: Call[]; stdout: string; stderr: string }> {
    const calls: Call[] = [];
    const server = createServer((request, response) => {
      let body = "";
      request.on("data", (chunk) => {
        body += String(chunk);
      });
      request.on("end", () => {
        const url = new URL(request.url ?? "/", `http://${request.headers.host}`);
        const path = url.pathname;
        calls.push({ method: request.method ?? "", path, body });
        const answer = answerTo(path, answers, Number(url.searchParams.get("page") ?? "1"));
        response.statusCode = answer.status;
        if (answer.nextPage !== undefined) {
          url.searchParams.set("page", String(answer.nextPage));
          response.setHeader("link", `<${url.href}>; rel="next"`);
        }
        response.setHeader("content-type", "application/json");
        response.end(JSON.stringify(answer.body));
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

      const edited = await runAgainst("labeled", { files: [".github/workflows/ci.yml"] });
      expect(edited.status).toBe(1);
      expect(enabled(edited.calls)).toEqual([]);
      expect(edited.stderr).toContain("owner merges it by hand");

      const pagedFiles = await runAgainst("labeled", {
        filePages: [["packages/core/src/Button.tsx"], [".github/workflows/ci.yml"]],
      });
      expect(pagedFiles.status).toBe(1);
      expect(enabled(pagedFiles.calls)).toEqual([]);
      expect(pagedFiles.stderr).toContain(".github/workflows/ci.yml");

      const draft = await runAgainst("labeled", { pull: { draft: true } });
      expect(draft.status).toBe(1);
      expect(enabled(draft.calls)).toEqual([]);
    },
  );

  test(
    "a pull request whose head repository was deleted is refused as one from another repository, and loses its label",
    { tags: ["rule:automerge-label-enables-merge"] },
    async () => {
      const orphan = await runAgainst("labeled", {
        pull: { head: { sha: "a".repeat(40), repo: null } },
      });
      expect(orphan.status).toBe(1);
      expect(enabled(orphan.calls)).toEqual([]);
      expect(labelRemoved(orphan.calls)).toBe(true);
      expect(orphan.stderr).toContain("another repository");
    },
  );

  const merged = (calls: Call[]) =>
    calls.filter((call) => call.method === "PUT" && call.path.endsWith("/pulls/7/merge"));
  const disabled = (calls: Call[]) =>
    calls.filter(
      (call) => call.path === "/graphql" && call.body.includes("disablePullRequestAutoMerge"),
    );
  const on = { auto_merge: { merge_method: "merge" } };

  test(
    "a pull request that can already merge is merged with a merge commit, auto-merge is pinned to the head the job read, and a refusal by GitHub removes the label and fails the job",
    { tags: ["rule:automerge-label-enables-merge"] },
    async () => {
      const clean = await runAgainst("labeled", { pull: { mergeable_state: "clean" } });
      expect(clean.status).toBe(0);
      expect(merged(clean.calls)).toHaveLength(1);
      expect(merged(clean.calls)[0]?.body).toContain('"merge_method":"merge"');
      expect(merged(clean.calls)[0]?.body).toContain("a".repeat(40));
      expect(enabled(clean.calls)).toEqual([]);

      for (const state of ["unstable", "has_hooks"]) {
        const mergeable = await runAgainst("labeled", { pull: { mergeable_state: state } });
        expect(mergeable.status, state).toBe(0);
        expect(merged(mergeable.calls), state).toHaveLength(1);
        expect(enabled(mergeable.calls), state).toEqual([]);
      }

      const pinned = await runAgainst("labeled");
      expect(enabled(pinned.calls)[0]?.body).toContain("expectedHeadOid");
      expect(enabled(pinned.calls)[0]?.body).toContain("a".repeat(40));

      const mergeRefused = await runAgainst("labeled", {
        pull: { mergeable_state: "clean" },
        merge: "refused",
      });
      expect(mergeRefused.status).toBe(1);
      expect(labelRemoved(mergeRefused.calls)).toBe(true);

      const refused = await runAgainst("labeled", { graphql: "errors" });
      expect(refused.status).toBe(1);
      expect(labelRemoved(refused.calls)).toBe(true);
      expect(refused.stderr).toContain("Pull request is not mergeable");

      const already = await runAgainst("labeled", { pull: on });
      expect(already.status).toBe(0);
      expect(enabled(already.calls)).toEqual([]);
    },
  );

  test(
    "a head behind its base gets the base merged into it at the head the job read, and neither merges nor turns auto-merge on until that push runs the job again",
    { tags: ["rule:automerge-label-enables-merge"] },
    async () => {
      const behind = await runAgainst("labeled", { pull: { mergeable_state: "behind" } });
      expect(behind.status).toBe(0);
      const updates = behind.calls.filter(
        (call) => call.method === "PUT" && call.path === "/repos/owner/repo/pulls/7/update-branch",
      );
      expect(updates).toHaveLength(1);
      expect(updates[0]?.body).toContain("a".repeat(40));
      expect(merged(behind.calls)).toEqual([]);
      expect(enabled(behind.calls)).toEqual([]);
      expect(labelRemoved(behind.calls)).toBe(false);
    },
  );

  test(
    "a push or an edit after the label runs the refusals again, turns auto-merge off and removes the label when one holds, and turns auto-merge on again when it is off and none holds",
    { tags: ["rule:automerge-label-enables-merge"] },
    async () => {
      for (const action of ["synchronize", "edited"] as const) {
        const harmless = await runAgainst(action, { pull: on });
        expect(harmless.status, action).toBe(0);
        expect(disabled(harmless.calls), action).toEqual([]);
        expect(labelRemoved(harmless.calls), action).toBe(false);

        const off = await runAgainst(action);
        expect(off.status, action).toBe(0);
        expect(enabled(off.calls), action).toHaveLength(1);

        const closed = await runAgainst(action, { pull: { state: "closed" } });
        expect(closed.status, action).toBe(0);
        expect(labelRemoved(closed.calls), action).toBe(false);
        expect(
          closed.calls.filter((call) => call.method !== "GET"),
          action,
        ).toEqual([]);

        const edited = await runAgainst(action, { pull: on, files: ["scripts/gate.ts"] });
        expect(edited.status, action).toBe(1);
        expect(disabled(edited.calls), action).toHaveLength(1);
        expect(labelRemoved(edited.calls), action).toBe(true);
      }
    },
  );

  test(
    "removing the label turns auto-merge off, and a failure to turn it off fails the job instead of reporting it off",
    { tags: ["rule:automerge-label-enables-merge"] },
    async () => {
      const wasOn = await runAgainst("unlabeled", { pull: on });
      expect(wasOn.status).toBe(0);
      expect(disabled(wasOn.calls)).toHaveLength(1);
      expect(enabled(wasOn.calls)).toEqual([]);

      const wasOff = await runAgainst("unlabeled");
      expect(wasOff.status).toBe(0);
      expect(disabled(wasOff.calls)).toEqual([]);

      const unreachable = await runAgainst("unlabeled", { pull: on, graphql: "unavailable" });
      expect(unreachable.status).not.toBe(0);
    },
  );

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
