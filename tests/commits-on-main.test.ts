import { spawnSync } from "node:child_process";
import { chmodSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { engineNames } from "#/scripts/browser-engines.mjs";
import { lastJudgedHead } from "#/scripts/commits-on-main.ts";
import { firesEveryDay } from "#/tests/support/daily-workflow.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { gateJobProblems, workflowAt } from "#/tests/support/workflows.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const workflowFile = ".github/workflows/commits-on-main.yml";
const script = join(repositoryRoot, "scripts/check-commits-on-main.ts");
const ownRun = 9;

const run = (id: number, conclusion: string | null) => ({ id, conclusion, head_sha: `head-${id}` });

test(
  "the daily check of the commits starts at the head of the newest earlier run that judged, passed or failed, and not at a run that GitHub refused, a person cancelled or that is this one",
  { tags: ["rule:job-daily-commits-on-main"] },
  () => {
    const from = (...runs: unknown[]) => lastJudgedHead({ workflow_runs: runs }, ownRun);

    expect(from(run(1, "success"), run(3, "failure"), run(2, "success"))).toBe("head-3");
    expect(from(run(4, "startup_failure"), run(5, "cancelled"), run(2, "success"))).toBe("head-2");
    expect(from(run(ownRun, "success"), run(6, null))).toBeUndefined();
    expect(() => lastJudgedHead({ message: "Not Found" }, ownRun)).toThrow("no list of runs");
  },
);

test(
  "the script gives a check the commits since the last run that judged, those of the last day when there is none, passes on how the check ended, and asks for nothing without its settings",
  { tags: ["rule:job-daily-commits-on-main"] },
  async () => {
    await inTemporaryTree(
      {
        "bin/gh": '#!/bin/sh\necho "$*" >> "$CALLS"\ncat "$ANSWER"\n',
        "check.mjs": "console.log(process.argv.slice(2).join(' '));\nprocess.exit(3);\n",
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
        const attempt = (answer: string, given: Record<string, string | undefined> = {}) =>
          spawnSync(process.execPath, [script, "check.mjs"], {
            cwd: root,
            encoding: "utf8",
            env: {
              ...process.env,
              PATH: `${join(root, "bin")}:${process.env.PATH}`,
              CALLS: calls,
              ANSWER: answer,
              GH_REPO: "someone/repository",
              WORKFLOW_FILE: "commits-on-main.yml",
              DEFAULT_BRANCH: "main",
              GITHUB_RUN_ID: String(ownRun),
              ...given,
            },
          });

        await inTemporaryTree(
          {
            "none.json": JSON.stringify({ workflow_runs: [] }),
            "one.json": JSON.stringify({
              workflow_runs: [{ ...run(1, "failure"), head_sha: judged }],
            }),
          },
          (answers) => {
            expect(attempt(join(answers, "none.json"), { GH_REPO: undefined }).status).toBe(2);
            const first = attempt(join(answers, "none.json"));
            expect([first.status, first.stdout]).toEqual([
              3,
              expect.stringContaining(`\n${old} HEAD\n`),
            ]);
            const later = attempt(join(answers, "one.json"));
            expect([later.status, later.stdout]).toEqual([
              3,
              expect.stringContaining(`\n${judged} HEAD\n`),
            ]);
          },
        );
        expect(readFileSync(calls, "utf8").trim().split("\n")).toEqual(
          Array(2).fill(
            "api repos/someone/repository/actions/workflows/commits-on-main.yml/runs?branch=main&status=completed&per_page=100",
          ),
        );
      },
    );
  },
);

test(
  `${workflowFile} runs every day and by hand, and has one read-only gate job for each check of the commits`,
  { tags: ["rule:job-daily-commits-on-main"] },
  () => {
    const workflow = workflowAt<{ schedule?: { cron?: string }[] }>(workflowFile);
    const env = {
      GH_TOKEN: "${{ github.token }}",
      GH_REPO: "${{ github.repository }}",
      WORKFLOW_FILE: "commits-on-main.yml",
      DEFAULT_BRANCH: "${{ github.event.repository.default_branch }}",
    };
    const step = (check: string) =>
      `node scripts/check-commits-on-main.ts scripts/check-${check}.ts`;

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
        env,
        setsUpJava: true,
        runsBeforeTheGate: [
          "vp install",
          `vp exec playwright install --with-deps ${engineNames.join(" ")}`,
        ],
      }),
      ...gateJobProblems(workflow, "fixes-carry-tests", step("fixes-carry-tests"), { env }),
      ...gateJobProblems(workflow, "raised-timeouts", step("raised-timeouts"), { env }),
    ]).toEqual([]);
  },
);
