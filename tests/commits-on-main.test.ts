import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { engineNames } from "#/scripts/browser-engines.mjs";
import { earlierRuns, hasJudged } from "#/scripts/commits-on-main.ts";
import { firesEveryDay } from "#/tests/support/daily-workflow.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { gateJobProblems, workflowAt } from "#/tests/support/workflows.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const workflowFile = ".github/workflows/commits-on-main.yml";
const script = join(repositoryRoot, "scripts/last-judged-commit.ts");
const ownRun = 9;

const run = (id: number) => ({ id, head_sha: `head-${id}` });
const jobs = (check: string, conclusion: string) => ({
  jobs: [
    {
      steps: [
        {
          name: `Run node scripts/last-judged-commit.ts ${check} >> "$GITHUB_ENV"`,
          conclusion: conclusion === "skipped" ? "failure" : "success",
        },
        { name: `Run node ${check} "$BASE" HEAD`, conclusion },
      ],
    },
  ],
});

test("the daily check of the commits looks at the earlier runs from the newest, so a run that is started again never starts at a newer one", () => {
  expect(
    earlierRuns({ workflow_runs: [run(1), run(12), run(ownRun), run(3)] }, ownRun).map(
      ({ head }) => head,
    ),
  ).toEqual(["head-3", "head-1"]);
  expect(() => earlierRuns({ message: "Not Found" }, ownRun)).toThrow("no list of workflow_runs");
});

test("a run has judged for a check when the step of that check passed or failed, and not when the step before it failed, the job was cancelled or judged for another check", () => {
  expect(hasJudged(jobs("a.ts", "success"), "a.ts")).toBe(true);
  expect(hasJudged(jobs("a.ts", "failure"), "a.ts")).toBe(true);
  expect(hasJudged(jobs("a.ts", "skipped"), "a.ts")).toBe(false);
  expect(hasJudged(jobs("a.ts", "cancelled"), "a.ts")).toBe(false);
  expect(hasJudged(jobs("b.ts", "success"), "a.ts")).toBe(false);
  expect(hasJudged({ jobs: [] }, "a.ts")).toBe(false);
});

test("the script names the commit the last run that judged ended at, the last one older than a day when there is none, and asks for nothing without its settings", async () => {
  await inTemporaryTree(
    {
      "bin/gh":
        '#!/bin/sh\necho "$*" >> "$CALLS"\ncase "$*" in *runs/2/jobs*) cat "$ANSWERS/unjudged.json";; *runs/1/jobs*) cat "$ANSWERS/judged.json";; *) cat "$ANSWERS/$RUNS";; esac\n',
    },
    async (root) => {
      chmodSync(join(root, "bin/gh"), 0o755);
      const commit = (at: string) => {
        gitInScratchRepository(root, ["commit", "--allow-empty", "-qm", "feat: a"], 0, {
          GIT_AUTHOR_DATE: at,
          GIT_COMMITTER_DATE: at,
        });
        return gitInScratchRepository(root, ["rev-parse", "HEAD"]).trim();
      };
      gitInScratchRepository(root, ["init", "-q"]);
      const old = commit("2026-12-01T00:00:00Z");
      const judged = commit(new Date().toISOString());
      const calls = join(root, "calls");
      const attempt = (runs: string, given: Record<string, string | undefined> = {}) =>
        spawnSync(process.execPath, [script, "check.mjs"], {
          cwd: root,
          encoding: "utf8",
          env: {
            ...process.env,
            PATH: `${join(root, "bin")}:${process.env.PATH}`,
            CALLS: calls,
            ANSWERS: join(root, "answers"),
            RUNS: runs,
            GH_REPO: "someone/repository",
            WORKFLOW_FILE: "commits-on-main.yml",
            DEFAULT_BRANCH: "main",
            GITHUB_RUN_ID: String(ownRun),
            ...given,
          },
        });
      mkdirSync(join(root, "answers"));
      const answer = (name: string, value: unknown) =>
        writeFileSync(join(root, "answers", name), JSON.stringify(value));
      answer("none.json", { workflow_runs: [] });
      answer("two.json", { workflow_runs: [run(2), { id: 1, head_sha: judged }] });
      answer("unjudged.json", jobs("check.mjs", "skipped"));
      answer("judged.json", jobs("check.mjs", "failure"));

      expect(attempt("none.json", { GH_REPO: undefined }).status).toBe(2);
      const first = attempt("none.json");
      expect([first.status, first.stdout]).toEqual([0, `BASE=${old}\n`]);
      const later = attempt("two.json");
      expect([later.status, later.stdout]).toEqual([0, `BASE=${judged}\n`]);
      const list =
        "api repos/someone/repository/actions/workflows/commits-on-main.yml/runs?branch=main&status=completed&per_page=100";
      expect(readFileSync(calls, "utf8").trim().split("\n")).toEqual([
        list,
        list,
        "api repos/someone/repository/actions/runs/2/jobs?per_page=100",
        "api repos/someone/repository/actions/runs/1/jobs?per_page=100",
      ]);
    },
  );
});

test(`${workflowFile} runs every day and by hand, and has one read-only gate job for each check of the commits, which finds where to start in a step of its own`, () => {
  const workflow = workflowAt<{ schedule?: { cron?: string }[] }>(workflowFile);
  const env = {
    GH_TOKEN: "${{ github.token }}",
    GH_REPO: "${{ github.repository }}",
    WORKFLOW_FILE: "commits-on-main.yml",
    DEFAULT_BRANCH: "${{ github.event.repository.default_branch }}",
  };
  const base = (check: string) => ({
    run: `node scripts/last-judged-commit.ts scripts/check-${check}.ts >> "$GITHUB_ENV"`,
    env,
  });
  const step = (check: string) => `node scripts/check-${check}.ts "$BASE" HEAD`;

  expect(Object.keys(workflow.on ?? {})).toEqual(["schedule", "workflow_dispatch"]);
  expect(workflow.on?.schedule?.some(({ cron }) => firesEveryDay(cron))).toBe(true);
  expect(workflow.permissions).toEqual({ contents: "read", actions: "read" });
  expect(Object.keys(workflow.jobs ?? {})).toEqual([
    "fails-first",
    "fixes-carry-tests",
    "raised-timeouts",
  ]);
  expect([
    ...gateJobProblems(workflow, "fails-first", step("fails-first"), {
      setsUpJava: true,
      runsBeforeTheGate: [
        "vp install",
        `vp exec playwright install --with-deps ${engineNames.join(" ")}`,
        base("fails-first"),
      ],
    }),
    ...gateJobProblems(workflow, "fixes-carry-tests", step("fixes-carry-tests"), {
      runsBeforeTheGate: [base("fixes-carry-tests")],
    }),
    ...gateJobProblems(workflow, "raised-timeouts", step("raised-timeouts"), {
      runsBeforeTheGate: [base("raised-timeouts")],
    }),
  ]).toEqual([]);
});

test("each check of the commits finds its own step by the name GitHub gives it, and no other job's", () => {
  const { jobs: written = {} } = workflowAt(workflowFile);
  const judgedBy = (check: string) =>
    Object.keys(written).filter((job) =>
      hasJudged(
        {
          jobs: [
            {
              steps: (written[job]?.steps ?? []).map(({ name, run: command, uses }) => ({
                name: name ?? `Run ${command ?? uses}`,
                conclusion: "success",
              })),
            },
          ],
        },
        `scripts/check-${check}.ts`,
      ),
    );

  expect(Object.keys(written).map(judgedBy)).toEqual(Object.keys(written).map((job) => [job]));
});
