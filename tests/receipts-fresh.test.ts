import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import {
  endedReceiptsJobOf,
  failuresInLog,
  notBeingChecked,
  owedOf,
  receiptsInLog,
  runsIn,
  stillOwed,
} from "#/scripts/receipts-fresh.ts";
import { coveredDigest, type CoveredDigest } from "#/scripts/verification-skills.ts";
import { workspaceFile } from "#/scripts/workspace-file.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { callsOf } from "#/tests/support/shims.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const check = join(repositoryRoot, "scripts/check-receipts-fresh.ts");
const rerun = join(repositoryRoot, "scripts/rerun-receipts-fresh.ts");
const digest = (hex: string) => hex as CoveredDigest;
const runs = "repos/{owner}/{repo}/actions/workflows/skill-checks.yml/runs";
const rerunRuns = "repos/{owner}/{repo}/actions/workflows/receipts-fresh.yml/runs";

const ghStandIn = (answers: string, log: string) => `#!${process.execPath}
const { appendFileSync, readFileSync } = require("node:fs");
const args = process.argv.slice(2);
appendFileSync(${JSON.stringify(log)}, args.join(" ") + "\\n");
const answers = JSON.parse(readFileSync(${JSON.stringify(answers)}, "utf8"));
const found = answers[args.join(" ")] ?? answers[args.at(-1)];
const asked = readFileSync(${JSON.stringify(log)}, "utf8").split("\\n").filter((line) => line === args.join(" ")).length;
const answer = found?.inTurn === undefined ? found : found.inTurn[Math.min(asked, found.inTurn.length) - 1];
if (answer === undefined) {
  process.stderr.write("HTTP 404: Not Found " + args.at(-1));
  process.exit(1);
}
const text = typeof answer === "string" ? answer : JSON.stringify(answer);
if (answers.knowsNoEscapeFlag) {
  if (args.includes("--allow-escape-sequences")) {
    process.stderr.write("unknown flag: --allow-escape-sequences\\n\\nUsage:  gh api <endpoint> [flags]");
    process.exit(1);
  }
} else if (text.includes("\\u001b") && !args.includes("--allow-escape-sequences")) {
  process.stderr.write("the response contains terminal escape sequences; pass --allow-escape-sequences to output it anyway");
  process.exit(1);
}
process.stdout.write(text);
`;

describe("the receipts a pull request owes", () => {
  test(
    "a skill owes the head digest of its covered tree only when that digest differs from the merge-base's",
    { tags: ["rule:pull-request-receipts-fresh"] },
    () => {
      expect(
        owedOf([
          { skill: "verify-a", base: digest("111111111111"), head: digest("aaaaaaaaaaaa") },
          { skill: "verify-b", base: digest("222222222222"), head: digest("222222222222") },
        ]),
      ).toEqual([{ skill: "verify-a", digest: "aaaaaaaaaaaa" }]);
    },
  );

  test(
    "the receipt line of the receipts job is read through the timestamp, the shard lines and the command echo are not, and a run's digest of another tree leaves the skill owing",
    { tags: ["rule:pull-request-receipts-fresh"] },
    () => {
      const log = [
        '2026-12-17T10:00:00.0000000Z ##[group]Run node scripts/skill-checks-ci.ts merge receipts | tee -a "$GITHUB_STEP_SUMMARY"',
        "2026-12-17T10:00:01.0000000Z - Skill checks shard 1/2: verify-a aaaaaaaaaaaa",
        "2026-12-17T10:00:02.0000000Z - Skill checks: verify-a aaaaaaaaaaaa, verify-b bbbbbbbbbbbb\r",
        "2026-12-17T10:00:03.0000000Z - Skill checks failed: verify-c cccccccccccc\r",
      ].join("\n");

      expect(receiptsInLog(log)).toEqual([
        { skill: "verify-a", digest: "aaaaaaaaaaaa" },
        { skill: "verify-b", digest: "bbbbbbbbbbbb" },
      ]);
      expect(failuresInLog(log)).toEqual([{ skill: "verify-c", digest: "cccccccccccc" }]);
      expect(
        stillOwed(
          [
            { skill: "verify-a", digest: "aaaaaaaaaaaa" },
            { skill: "verify-b", digest: "cccccccccccc" },
          ],
          receiptsInLog(log),
        ),
      ).toEqual([{ skill: "verify-b", digest: "cccccccccccc" }]);
    },
  );

  test("the runs and the receipts job are read from GitHub's answers, a receipts job that has not ended or was skipped not at all", () => {
    const listed = runsIn({ workflow_runs: [{ id: 3 }, { id: 2 }, { status: "queued" }] });
    expect(listed.map(({ id }) => id)).toEqual([3, 2]);
    expect(runsIn({})).toEqual([]);
    const jobs = (conclusion: string | null) => ({
      jobs: [
        { id: 10, name: "checks (verify-a)", conclusion: "success" },
        { id: 11, name: "receipts", conclusion },
      ],
    });
    expect(endedReceiptsJobOf(jobs("success"))).toEqual({ id: 11, passed: true });
    expect(endedReceiptsJobOf(jobs("failure"))).toEqual({ id: 11, passed: false });
    expect(endedReceiptsJobOf(jobs(null))).toBe("running");
    expect(endedReceiptsJobOf({ jobs: [{ id: 9, name: "plan", conclusion: null }] })).toBe(
      "running",
    );
    expect(endedReceiptsJobOf({ jobs: [{ id: 9, name: "plan", conclusion: "cancelled" }] })).toBe(
      undefined,
    );
    expect(endedReceiptsJobOf(jobs("skipped"))).toBeUndefined();
    expect(endedReceiptsJobOf(jobs("cancelled"))).toBeUndefined();
    expect(
      endedReceiptsJobOf({
        jobs: [...jobs("cancelled").jobs, { name: "rerun-receipts-fresh", conclusion: null }],
      }),
    ).toBeUndefined();
  });
});

test(
  "a failure is held back only by a newer run that is still running and may check its skill, whatever the branch is called",
  { tags: ["rule:pull-request-receipts-fresh"] },
  () => {
    const failure = { skill: "verify-a", digest: "aaaaaaaaaaaa", run: 8 };
    const heldBackBy = (id: number, asked: string) => {
      const running = runsIn({
        workflow_runs: [{ id, display_title: `Skill checks for verify-tabs: ${asked}` }],
      });
      return notBeingChecked([failure], running, "verify-tabs").length === 0;
    };

    expect(heldBackBy(7, "the skills the branch changes")).toBe(false);
    expect(heldBackBy(9, "the skills the branch changes")).toBe(true);
    expect(heldBackBy(9, "verify-b, verify-a")).toBe(true);
    expect(heldBackBy(9, "verify-b")).toBe(false);
  },
);

async function inScratchBranch(
  answers: (digest: string) => Record<string, unknown>,
  use: (scratch: {
    digest: string;
    run: (script: string, ...args: string[]) => ReturnType<typeof spawnSync> & { calls: string[] };
  }) => void,
): Promise<void> {
  await inTemporaryTree({ [workspaceFile]: "catalog: {}\n", "bin/.keep": "" }, (root) => {
    const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
    const skill = "verify-primitives";
    const write = (file: string, text: string, message: string) => {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), text);
      git("add", "--all");
      git("commit", "--quiet", `--message=${message}`);
    };
    git("init", "--quiet", "--initial-branch=main");
    write(
      `.agents/skills/${skill}/SKILL.md`,
      `# Verify primitives\n\n| Covered code | What the checks assume about it |\n| --- | --- |\n| \`packages/primitives\`, \`pnpm-workspace.yaml\` | fixture |\n`,
      "add skill",
    );
    write(`.agents/skills/${skill}/checks.ts`, "export default {};\n", "add checks");
    write("packages/primitives/index.ts", "export const x = 1;\n", "add code");
    git("update-ref", "refs/remotes/origin/main", "main");
    git("switch", "--quiet", "--create", "topic");
    write(workspaceFile, "catalog: { a: 2 }\n", "bump");
    expect(git("diff", "--name-status", "main", "HEAD")).toBe(`M\t${workspaceFile}`);
    const objectIds = new Map(
      git("ls-tree", "-r", "-t", "-z", "HEAD")
        .split("\0")
        .filter(Boolean)
        .flatMap((entry) => {
          const match = /^[0-7]+ \w+ ([0-9a-f]{40})\t(.+)$/.exec(entry);
          return match === null ? [] : [[match[2] as string, match[1] as string] as const];
        }),
    );
    const headDigest = coveredDigest(
      ["packages/primitives", workspaceFile, `.agents/skills/${skill}/checks.ts`],
      (path) => objectIds.get(path),
    );
    const gh = join(root, "bin/gh");
    writeFileSync(join(root, "answers"), JSON.stringify(answers(headDigest)));
    writeFileSync(gh, ghStandIn(join(root, "answers"), `${gh}.calls`));
    chmodSync(gh, 0o755);
    const env = { ...process.env, PATH: `${join(root, "bin")}:${process.env.PATH}` };
    use({
      digest: headDigest,
      run: (script, ...args) => ({
        ...spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: "utf8", env }),
        calls: callsOf(gh),
      }),
    });
  });
}

const jobs = (conclusion: string | null) => ({
  jobs: [{ id: 11, name: "receipts", conclusion }],
});
const logOf = (receipts: string) =>
  `2026-12-17T10:00:01.0000000Z \u001b[36;1mnode scripts/run-skill-checks.ts\u001b[0m\n2026-12-17T10:00:02.0000000Z - Skill checks: ${receipts}\n`;
const failedLogOf = (failures: string) =>
  `2026-12-17T10:00:02.0000000Z - Skill checks failed: ${failures}\n`;
const onTopic = "Skill checks for topic: the skills the branch changes";
const jobsEndpoint = "repos/{owner}/{repo}/actions/runs/7/jobs";
const logEndpoint = "repos/{owner}/{repo}/actions/jobs/11/logs";
const head = ["--base", "refs/remotes/origin/main", "--head", "HEAD", "--branch", "topic"];

describe("the skills a push need not plan", () => {
  const module = JSON.stringify(join(repositoryRoot, "scripts/branch-receipts.ts"));
  const code = `import { passedOn } from ${module};
console.log(JSON.stringify(passedOn("topic", "origin/main")));`;
  const answersWith = (receipts: string) => ({
    [runs]: { workflow_runs: [{ id: 7, conclusion: "failure" }] },
    [jobsEndpoint]: jobs("success"),
    [logEndpoint]: logOf(receipts),
  });
  const cases: [string, (digest: string) => Record<string, unknown>, string[]][] = [
    [
      "are those whose digest a run of the branch printed",
      (at) => answersWith(`verify-primitives ${at}`),
      ["verify-primitives"],
    ],
    [
      "are none when only another digest was printed",
      () => answersWith("verify-primitives 111111111111"),
      [],
    ],
    ["are none when GitHub does not answer", () => ({}), []],
  ];

  for (const [title, answers, passed] of cases) {
    test(title, { tags: ["rule:job-daily-skill-checks"] }, async () => {
      await inScratchBranch(answers, ({ run }) => {
        const read = run("--input-type=module", "--eval", code);

        expect(JSON.parse(String(read.stdout)), String(read.stderr)).toEqual(passed);
        expect(read.calls.length).toBeGreaterThan(0);
        expect(read.calls.some((call) => call.includes("workflow_dispatch"))).toBe(false);
      });
    });
  }
});

describe("check-receipts-fresh", () => {
  test(
    "passes and says not run for a skill whose covered tree changed when no run judged its digest, and says nothing once a run printed its receipt",
    { tags: ["rule:pull-request-receipts-fresh"] },
    async () => {
      await inScratchBranch(
        () => ({ [runs]: { workflow_runs: [] } }),
        ({ digest, run }) => {
          const missing = run(check, ...head);

          expect([missing.status, missing.stderr]).toEqual([0, ""]);
          expect(missing.stdout).toMatch(/^::notice title=Skill checks not run::/);
          expect(missing.stdout).toContain(`verify-primitives (receipt at ${digest})`);
          expect(missing.stdout).not.toContain("has not ended");
        },
      );
      await inScratchBranch(
        (digest) => ({
          [runs]: { workflow_runs: [{ id: 7, conclusion: null, display_title: onTopic }] },
          [jobsEndpoint]: jobs("success"),
          [logEndpoint]: logOf(`verify-primitives ${digest}`),
        }),
        ({ run }) => {
          const fresh = run(check, ...head);

          expect([fresh.status, fresh.stderr]).toEqual([0, ""]);
        },
      );
    },
  );

  test(
    "reads the log with a gh that does not know --allow-escape-sequences",
    { tags: ["rule:pull-request-receipts-fresh"] },
    async () => {
      await inScratchBranch(
        (digest) => ({
          knowsNoEscapeFlag: true,
          [runs]: { workflow_runs: [{ id: 7, conclusion: null, display_title: onTopic }] },
          [jobsEndpoint]: jobs("success"),
          [logEndpoint]: logOf(`verify-primitives ${digest}`),
        }),
        ({ run }) => {
          const fresh = run(check, ...head);

          expect([fresh.status, fresh.stderr]).toEqual([0, ""]);
        },
      );
    },
  );

  test(
    "says not run for a receipt or a failure of another digest, and for this one follows the newest run that judged it",
    { tags: ["rule:pull-request-receipts-fresh"] },
    async () => {
      await inScratchBranch(
        () => ({
          [runs]: { workflow_runs: [{ id: 7, conclusion: "success", display_title: onTopic }] },
          [jobsEndpoint]: jobs("success"),
          [logEndpoint]: logOf("verify-primitives 111111111111"),
        }),
        ({ digest, run }) => {
          const stale = run(check, ...head);

          expect(stale.status).toBe(0);
          expect(stale.stdout).toContain(`verify-primitives (receipt at ${digest})`);
        },
      );
      await inScratchBranch(
        () => ({
          [runs]: { workflow_runs: [{ id: 7, conclusion: "failure", display_title: onTopic }] },
          [jobsEndpoint]: jobs("failure"),
          [logEndpoint]: failedLogOf("verify-primitives 111111111111"),
        }),
        ({ digest, run }) => {
          const stale = run(check, ...head);

          expect(stale.status).toBe(0);
          expect(stale.stdout).toContain(`verify-primitives (receipt at ${digest})`);
        },
      );
      for (const conclusion of ["success", "failure"]) {
        await inScratchBranch(
          (digest) => ({
            [runs]: { workflow_runs: [{ id: 7, conclusion: "failure", display_title: onTopic }] },
            [jobsEndpoint]: jobs(conclusion),
            [logEndpoint]: `${logOf("verify-form 222222222222")}${failedLogOf(`verify-primitives ${digest}`)}`,
          }),
          ({ digest, run }) => {
            const failed = run(check, ...head);

            expect([failed.status, failed.stdout]).toEqual([1, ""]);
            expect(failed.stderr).toContain(
              `verify-primitives failed its skill checks at ${digest} in run 7`,
            );
          },
        );
      }
      await inScratchBranch(
        (digest) => ({
          [runs]: {
            workflow_runs: [
              { id: 7, conclusion: "failure", display_title: onTopic },
              { id: 8, conclusion: "success", display_title: onTopic },
            ],
          },
          [jobsEndpoint]: jobs("failure"),
          [logEndpoint]: failedLogOf(`verify-primitives ${digest}`),
          "repos/{owner}/{repo}/actions/runs/8/jobs": {
            jobs: [{ id: 12, name: "receipts", conclusion: "success" }],
          },
          "repos/{owner}/{repo}/actions/jobs/12/logs": logOf(`verify-primitives ${digest}`),
        }),
        ({ run }) => {
          const passed = run(check, ...head);

          expect([passed.status, passed.stdout, passed.stderr]).toEqual([0, "", ""]);
        },
      );
      await inScratchBranch(
        (digest) => ({
          [runs]: {
            workflow_runs: [
              { id: 7, conclusion: "failure", display_title: onTopic },
              { id: 6, conclusion: "success", display_title: onTopic },
            ],
          },
          [jobsEndpoint]: jobs("failure"),
          [logEndpoint]: failedLogOf(`verify-primitives ${digest}`),
          "repos/{owner}/{repo}/actions/runs/6/jobs": {
            jobs: [{ id: 12, name: "receipts", conclusion: "success" }],
          },
          "repos/{owner}/{repo}/actions/jobs/12/logs": logOf(`verify-primitives ${digest}`),
        }),
        ({ run }) => {
          expect(run(check, ...head).status).toBe(1);
          expect(run(check, ...head, "--print").status).toBe(1);
        },
      );
      await inScratchBranch(
        (digest) => ({
          [runs]: { workflow_runs: [{ id: 7, conclusion: "success", display_title: onTopic }] },
          [jobsEndpoint]: jobs("failure"),
          [logEndpoint]: logOf(`verify-primitives ${digest}`),
        }),
        ({ run }) => {
          const failed = run(check, ...head);

          expect(failed.status).toBe(0);
          expect(failed.stdout).toContain("not run");
        },
      );
    },
  );

  test(
    "passes while the checks that the branch asked for still run, and says that they have not ended",
    { tags: ["rule:pull-request-receipts-fresh"] },
    async () => {
      await inScratchBranch(
        () => ({
          [`api -X GET -f branch=topic -f per_page=100 -f page=1 ${runs}`]: {
            workflow_runs: [{ id: 7, conclusion: null, display_title: onTopic }],
          },
          [`api -X GET -f event=workflow_dispatch -f per_page=100 -f page=1 ${runs}`]: {
            workflow_runs: [],
          },
          [jobsEndpoint]: jobs(null),
        }),
        ({ run }) => {
          const running = run(check, ...head);

          expect(running.status).toBe(0);
          expect(running.stdout).toContain("Run 7 on topic has not ended");
        },
      );
    },
  );

  test(
    "a failure counts only from a run of this branch with no newer one still running that may check the skill, and a run by hand for this branch counts over an older receipt",
    { tags: ["rule:pull-request-receipts-fresh"] },
    async () => {
      const outcomeOf = async (title: string, newer: readonly unknown[]) => {
        let outcome: unknown;
        await inScratchBranch(
          (digest) => ({
            [`api -X GET -f branch=topic -f per_page=100 -f page=1 ${runs}`]: {
              workflow_runs: newer,
            },
            [`api -X GET -f event=workflow_dispatch -f per_page=100 -f page=1 ${runs}`]: {
              workflow_runs: [{ id: 7, conclusion: "failure", display_title: title }],
            },
            [jobsEndpoint]: jobs("failure"),
            [logEndpoint]: failedLogOf(`verify-primitives ${digest}`),
            "repos/{owner}/{repo}/actions/runs/8/jobs": jobs(null),
            "repos/{owner}/{repo}/actions/runs/6/jobs": {
              jobs: [{ id: 12, name: "receipts", conclusion: "success" }],
            },
            "repos/{owner}/{repo}/actions/jobs/12/logs": logOf(`verify-primitives ${digest}`),
          }),
          ({ run }) => {
            outcome = run(check, ...head).status;
          },
        );
        return outcome;
      };

      expect(await outcomeOf("Skill checks for topic: verify-primitives", [])).toBe(1);
      expect(await outcomeOf("Skill checks for topic-2: verify-primitives", [])).toBe(0);
      expect(
        await outcomeOf("Skill checks for topic: verify-primitives", [
          { id: 8, conclusion: null, display_title: onTopic },
        ]),
      ).toBe(0);
      expect(
        await outcomeOf("Skill checks for topic: verify-primitives", [
          { id: 8, conclusion: null, display_title: "Skill checks for topic: verify-form" },
        ]),
      ).toBe(1);
      expect(
        await outcomeOf("Skill checks for topic: verify-primitives", [
          { id: 6, conclusion: "success", display_title: onTopic },
        ]),
      ).toBe(1);
    },
  );

  test(
    "counts a run started by hand on another branch, pages past a hundred skipped runs",
    { tags: ["rule:pull-request-receipts-fresh"] },
    async () => {
      const failed = Array.from({ length: 100 }, (_, index) => ({
        id: 100 + index,
        conclusion: "skipped",
      }));
      const list = (filters: string, page: number) =>
        `api -X GET ${filters} -f per_page=100 -f page=${page} ${runs}`;
      const jobOf = (run: number, job: number) => [
        `repos/{owner}/{repo}/actions/runs/${run}/jobs`,
        { jobs: [{ id: job, name: "receipts", conclusion: "success" }] },
      ];
      const logAt = (job: number) => `repos/{owner}/{repo}/actions/jobs/${job}/logs`;
      await inScratchBranch(
        (digest) => ({
          [list("-f branch=topic", 1)]: { workflow_runs: failed },
          [list("-f branch=topic", 2)]: {
            workflow_runs: [{ id: 7, conclusion: "success", display_title: onTopic }],
          },
          [list("-f event=workflow_dispatch", 1)]: { workflow_runs: [] },
          ...Object.fromEntries([jobOf(7, 11)]),
          [logAt(11)]: logOf(`verify-primitives ${digest}`),
        }),
        ({ run }) => {
          const paged = run(check, ...head);

          expect([paged.status, paged.stderr]).toEqual([0, ""]);
          expect(paged.calls.some((call) => call.endsWith("actions/runs/100/jobs"))).toBe(false);
        },
      );
      await inScratchBranch(
        (digest) => ({
          [list("-f branch=topic", 1)]: { workflow_runs: [] },
          [list("-f event=workflow_dispatch", 1)]: {
            workflow_runs: [{ id: 8, conclusion: "success", display_title: onTopic }],
          },
          ...Object.fromEntries([jobOf(8, 12)]),
          [logAt(12)]: logOf(`verify-primitives ${digest}`),
        }),
        ({ run }) => {
          const dispatched = run(check, ...head);

          expect([dispatched.status, dispatched.stderr]).toEqual([0, ""]);
        },
      );
    },
  );

  test(
    "passes over a run whose log cannot be read and a skipped run, and counts a run whose last job failed after its receipts job passed",
    { tags: ["rule:pull-request-receipts-fresh"] },
    async () => {
      const list = `api -X GET -f branch=topic -f per_page=100 -f page=1 ${runs}`;
      await inScratchBranch(
        (digest) => ({
          [`api -X GET -f event=workflow_dispatch -f per_page=100 -f page=1 ${runs}`]: {
            workflow_runs: [],
          },
          [list]: {
            workflow_runs: [
              { id: 10, conclusion: "success", display_title: onTopic },
              { id: 9, conclusion: "skipped", display_title: onTopic },
              { id: 7, conclusion: "failure", display_title: onTopic },
            ],
          },
          "repos/{owner}/{repo}/actions/runs/10/jobs": {
            jobs: [{ id: 10, name: "receipts", conclusion: "success" }],
          },
          [jobsEndpoint]: jobs("success"),
          [logEndpoint]: logOf(`verify-primitives ${digest}`),
        }),
        ({ run }) => {
          const done = run(check, ...head);

          expect(done.status).toBe(0);
          expect(done.stderr).toContain("Passed over run 10: gh api");
          expect(done.calls.some((call) => call.endsWith("actions/runs/9/jobs"))).toBe(false);
        },
      );
    },
  );

  test(
    "counts a cancelled run whose receipts job passed, and says how many runs it could not read when a digest is still owed",
    { tags: ["rule:pull-request-receipts-fresh"] },
    async () => {
      const list = `api -X GET -f branch=topic -f per_page=100 -f page=1 ${runs}`;
      await inScratchBranch(
        (digest) => ({
          [`api -X GET -f event=workflow_dispatch -f per_page=100 -f page=1 ${runs}`]: {
            workflow_runs: [],
          },
          [list]: { workflow_runs: [{ id: 7, conclusion: "cancelled", display_title: onTopic }] },
          [jobsEndpoint]: jobs("success"),
          [logEndpoint]: logOf(`verify-primitives ${digest}`),
        }),
        ({ run }) => {
          const done = run(check, ...head);

          expect([done.status, done.stderr]).toEqual([0, ""]);
        },
      );
      await inScratchBranch(
        () => ({
          [list]: { workflow_runs: [{ id: 7, conclusion: "success", display_title: onTopic }] },
          [`api -X GET -f event=workflow_dispatch -f per_page=100 -f page=1 ${runs}`]: {
            workflow_runs: [],
          },
        }),
        ({ run }) => {
          const unread = run(check, ...head);

          expect(unread.status).toBe(0);
          expect(unread.stderr).toContain("Passed over run 7: gh api");
          expect(unread.stdout).toContain("1 run could not be read");
        },
      );
    },
  );

  test(
    "with --print, prints the receipt line of every owed digest a passed run printed, for the pull request body, and still fails while one is owed",
    { tags: ["rule:pull-request-receipts-fresh"] },
    async () => {
      await inScratchBranch(
        (digest) => ({
          [runs]: { workflow_runs: [{ id: 7, conclusion: "success", display_title: onTopic }] },
          [jobsEndpoint]: jobs("success"),
          [logEndpoint]: logOf(`verify-form 222222222222, verify-primitives ${digest}`),
        }),
        ({ digest, run }) => {
          const printed = run(check, ...head, "--print");

          expect([printed.status, printed.stdout, printed.stderr]).toEqual([
            0,
            `- Skill checks: verify-primitives ${digest}\n`,
            "",
          ]);
        },
      );
      await inScratchBranch(
        () => ({ [runs]: { workflow_runs: [] } }),
        ({ digest, run }) => {
          const owed = run(check, ...head, "--print");

          expect([owed.status, owed.stdout]).toEqual([1, ""]);
          expect(owed.stderr).toContain(`verify-primitives (receipt at ${digest})`);
          expect(owed.stderr).not.toContain("::notice");
        },
      );
      await inScratchBranch(
        () => ({}),
        ({ run }) => {
          const nothing = run(
            check,
            "--base",
            "HEAD",
            "--head",
            "HEAD",
            "--branch",
            "topic",
            "--print",
          );

          expect([nothing.status, nothing.stdout, nothing.calls]).toEqual([0, "", []]);
          expect(nothing.stderr).toContain("no receipt is owed");
        },
      );
    },
  );

  test(
    "asks GitHub nothing when no check skill's covered tree changed",
    { tags: ["rule:pull-request-receipts-fresh"] },
    async () => {
      await inScratchBranch(
        () => ({}),
        ({ run }) => {
          const nothing = run(check, "--base", "HEAD", "--head", "HEAD", "--branch", "topic");

          expect([nothing.status, nothing.calls]).toEqual([0, []]);
        },
      );
    },
  );

  test("exits 2 with the usage when an argument is missing", async () => {
    await inScratchBranch(
      () => ({}),
      ({ run }) => {
        expect(run(check, "--base", "HEAD").status).toBe(2);
      },
    );
  });
});

describe("rerun-receipts-fresh", () => {
  test(
    "runs the branch's latest receipts-fresh run again, a passed one too, since a skill may have failed after it, and does nothing when there is none",
    { tags: ["rule:pull-request-receipts-fresh"] },
    async () => {
      await inScratchBranch(
        () => ({
          [rerunRuns]: { workflow_runs: [{ id: 5, status: "completed" }] },
          "repos/{owner}/{repo}/actions/runs/5/rerun": "",
        }),
        ({ run }) => {
          const done = run(rerun, "topic");

          expect(done.status).toBe(0);
          expect(done.calls.at(-1)).toBe("api -X POST repos/{owner}/{repo}/actions/runs/5/rerun");
          expect(done.calls.some((call) => call.includes("status="))).toBe(false);
        },
      );
      await inScratchBranch(
        () => ({ [rerunRuns]: { workflow_runs: [{ id: 5, status: "completed" }] } }),
        ({ run }) => {
          const refused = run(rerun, "topic");

          expect(refused.status).toBe(0);
          expect(refused.stdout).toContain("cannot be run again");
        },
      );
      await inScratchBranch(
        () => ({
          [rerunRuns]: {
            inTurn: ["in_progress", "completed"].map((status) => ({
              workflow_runs: [{ id: 5, status }],
            })),
          },
          "repos/{owner}/{repo}/actions/runs/5/rerun": "",
        }),
        ({ run }) => {
          const waited = run(rerun, "topic");

          expect(waited.stdout).toContain("Ran receipts-fresh.yml run 5 again.");
          expect(waited.calls).toHaveLength(3);
        },
      );
      await inScratchBranch(
        () => ({ [rerunRuns]: { workflow_runs: [] } }),
        ({ run }) => {
          const nothing = run(rerun, "topic");

          expect(nothing.status).toBe(0);
          expect(nothing.calls.some((call) => call.includes("-X POST"))).toBe(false);
        },
      );
    },
  );
});
