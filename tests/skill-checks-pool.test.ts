import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { defaultJobs, runSkillsInWorktrees } from "#/scripts/run-skill-checks.ts";
import { skillChecks, type Break, type Observed, type Run } from "#/scripts/skill-checks.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const passed: Observed = { end: { kind: "exited", code: 0 }, output: "", tests: [] };
const failed: Observed = { end: { kind: "exited", code: 1 }, output: "", tests: [] };

function breakOf(name: string): Break {
  return {
    name,
    why: "A pool test.",
    edits: [{ file: "src/code.ts", replace: "value = 1", with: "value = 2" }],
    steps: [
      {
        run: { tool: "vitest", files: [`tests/${name}.test.ts`] },
        expect: { fail: [{ file: `tests/${name}.test.ts`, test: "checks value" }] },
      },
    ],
  };
}

test(
  "one pool of worktrees runs the breaks of every skill at once, never more at a time than jobs, each quick run has the machine to itself, and each skill gets only its own problems in the order of its checks",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree({ "src/code.ts": "export const value = 1;\n" }, async (directory) => {
      const git = (args: readonly string[]) => gitInScratchRepository(directory, args);
      git(["init"]);
      git(["add", "."]);
      git(["commit", "-m", "chore: init"]);

      let running = 0;
      let mostRunning = 0;
      const besideQuickRuns: number[] = [];
      const worktrees = new Set<string>();
      const skills = [
        {
          skill: "verify-first",
          checks: skillChecks({
            run: [
              { tool: "vitest", files: ["tests/a.test.ts"], projects: ["node"] },
              { tool: "vitest", files: ["tests/b.test.ts"], projects: ["node"] },
            ],
            breaks: [breakOf("a")],
          }),
        },
        {
          skill: "verify-second",
          checks: skillChecks({ run: [], breaks: [breakOf("b"), breakOf("c")] }),
        },
      ];

      const results = await runSkillsInWorktrees({
        repoRoot: directory,
        skills,
        mode: "all",
        jobs: 2,
        execute: async (run, worktree) => {
          running += 1;
          mostRunning = Math.max(mostRunning, running);
          worktrees.add(worktree);
          const isBreak = run.tool === "vitest" && run.projects === undefined;
          if (!isBreak) besideQuickRuns.push(running - 1);
          await new Promise((resolve) => setTimeout(resolve, 50));
          if (!isBreak) besideQuickRuns.push(running - 1);
          running -= 1;
          return isBreak
            ? failed
            : run.tool === "vitest" && run.files[0]?.includes("b.test")
              ? failed
              : passed;
        },
      });

      expect(mostRunning).toBe(2);
      expect(besideQuickRuns).toEqual([0, 0, 0, 0]);
      expect(worktrees.size).toBe(2);
      expect(results.map(({ skill }) => skill)).toEqual(["verify-first", "verify-second"]);
      const [first, second] = results;
      expect(first?.problems).toHaveLength(2);
      expect(first?.problems[0]).toContain("verify-first quick run 2");
      expect(first?.problems[1]).toContain('break "a"');
      expect(second?.problems.every((problem) => problem.includes("verify-second"))).toBe(true);
      expect(git(["worktree", "list", "--porcelain"]).match(/^worktree /gm)).toHaveLength(1);
    });
  },
);

test(
  "the pool starts the quick runs before the breaks, and of each the ones that cost most first",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree({ "src/code.ts": "export const value = 1;\n" }, async (directory) => {
      const git = (args: readonly string[]) => gitInScratchRepository(directory, args);
      git(["init"]);
      git(["add", "."]);
      git(["commit", "-m", "chore: init"]);

      const started: string[] = [];
      await runSkillsInWorktrees({
        repoRoot: directory,
        skills: [
          {
            skill: "verify-order",
            checks: skillChecks({
              run: [{ tool: "check" }],
              breaks: [breakOf("a")],
            }),
          },
          {
            skill: "verify-e2e",
            checks: skillChecks({
              run: [{ tool: "e2e", files: ["apps/playground/tests/x.e2e.ts"] }],
              breaks: [],
            }),
          },
        ],
        mode: "all",
        jobs: 1,
        execute: (run) => {
          started.push(run.tool);
          return passed;
        },
      });

      expect(started).toEqual(["e2e", "check", "vitest"]);
    });
  },
);

test(
  "a task starts in a worktree that holds nothing an earlier task left, and the same skill named twice reports each of its problems once in each result",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree({ "src/code.ts": "export const value = 1;\n" }, async (directory) => {
      const git = (args: readonly string[]) => gitInScratchRepository(directory, args);
      git(["init"]);
      git(["add", "."]);
      git(["commit", "-m", "chore: init"]);

      const leftBehind: boolean[] = [];
      const twice = {
        skill: "verify-twice",
        checks: skillChecks({ run: [], breaks: [breakOf("a")] }),
      };
      const results = await runSkillsInWorktrees({
        repoRoot: directory,
        skills: [twice, twice],
        mode: "breaks",
        jobs: 1,
        execute: (_run, worktree) => {
          leftBehind.push(existsSync(join(worktree, "left-by-a-task.txt")));
          writeFileSync(join(worktree, "left-by-a-task.txt"), "x\n");
          return passed;
        },
      });

      const [once] = await runSkillsInWorktrees({
        repoRoot: directory,
        skills: [twice],
        mode: "breaks",
        execute: () => passed,
      });
      expect(leftBehind).toEqual([false, false]);
      expect(once?.problems.length).toBeGreaterThan(0);
      expect(results.map(({ problems }) => problems)).toEqual([once?.problems, once?.problems]);
    });
  },
);

test(
  "what the quick runs built is in the task cache of every worktree before the first break starts",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    const files = {
      "src/code.ts": "export const value = 1;\n",
      "node_modules/installed.js": "",
      ".gitignore": ".vite\n",
    };
    await inTemporaryTree(files, async (directory) => {
      const git = (args: readonly string[]) => gitInScratchRepository(directory, args);
      git(["init"]);
      git(["add", "."]);
      git(["commit", "-m", "chore: init"]);
      const cached = new Map<string, boolean>();

      await runSkillsInWorktrees({
        repoRoot: directory,
        skills: [
          {
            skill: "verify-cache",
            checks: skillChecks({
              run: [{ tool: "check" }],
              breaks: [breakOf("a"), breakOf("b")],
            }),
          },
        ],
        mode: "all",
        jobs: 2,
        execute: async (run, worktree) => {
          const cache = join(worktree, "node_modules", ".vite", "task-cache");
          if (run.tool === "check") {
            mkdirSync(cache, { recursive: true });
            writeFileSync(join(cache, "built"), "x");
            return passed;
          }
          cached.set(worktree, existsSync(join(cache, "built")));
          await new Promise((resolve) => setTimeout(resolve, 50));
          return failed;
        },
      });

      expect([...cached.values()]).toEqual([true, true]);
    });
  },
);

test(
  "the default number of worktrees is half the processors, at least 1 and at most 4",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    expect(defaultJobs()).toBe(Math.max(1, Math.min(4, Math.floor(availableParallelism() / 2))));
    expect(defaultJobs()).toBeGreaterThanOrEqual(1);
    expect(defaultJobs()).toBeLessThanOrEqual(4);
  },
);

test(
  "a run with no task adds no worktree, quick runs alone add one, and a task that throws fails its skill and starts none of its other tasks, while the other skills run whole",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree({ "src/code.ts": "export const value = 1;\n" }, async (directory) => {
      const git = (args: readonly string[]) => gitInScratchRepository(directory, args);
      git(["init"]);
      git(["add", "."]);
      git(["commit", "-m", "chore: init"]);
      const hook = join(directory, ".git", "hooks", "post-checkout");
      const added = join(directory, "added-worktrees.txt");
      writeFileSync(hook, `#!/bin/sh\necho "$PWD" >> '${added}'\n`);
      chmodSync(hook, 0o755);

      await runSkillsInWorktrees({
        repoRoot: directory,
        skills: [{ skill: "verify-empty", checks: skillChecks({ run: [], breaks: [] }) }],
        mode: "all",
        jobs: 2,
        execute: () => passed,
      });
      expect(existsSync(added)).toBe(false);

      await runSkillsInWorktrees({
        repoRoot: directory,
        skills: [
          {
            skill: "verify-runs",
            checks: skillChecks({ run: [{ tool: "check" }, { tool: "check" }], breaks: [] }),
          },
        ],
        mode: "all",
        jobs: 2,
        execute: () => passed,
      });
      expect(readFileSync(added, "utf8").trim().split("\n")).toHaveLength(1);

      let started = 0;
      const ran: string[] = [];
      const results = await runSkillsInWorktrees({
        repoRoot: directory,
        skills: [
          {
            skill: "verify-crash",
            checks: skillChecks({
              run: [],
              breaks: [breakOf("a"), breakOf("b"), breakOf("c"), breakOf("d")],
            }),
          },
          {
            skill: "verify-neighbour",
            checks: skillChecks({ run: [{ tool: "tlc", model: "formal/n.tla.ts" }], breaks: [] }),
          },
          {
            skill: "verify-after",
            checks: skillChecks({ run: [], breaks: [breakOf("n")] }),
          },
        ],
        mode: "all",
        jobs: 2,
        execute: async (run) => {
          const file = run.tool === "vitest" ? (run.files[0] ?? "") : run.tool;
          ran.push(file);
          if (file === "tlc") return passed;
          started += 1;
          if (started === 1) throw new Error("browser install failed");
          await new Promise((resolve) => setTimeout(resolve, 50));
          return passed;
        },
      });
      const [crash, neighbour, after] = results;
      expect(crash?.ok).toBe(false);
      expect(crash?.problems).toContainEqual(expect.stringContaining("browser install failed"));
      expect(neighbour).toMatchObject({ ok: true });
      expect(after?.problems).not.toContainEqual(expect.stringContaining("did not run to its end"));
      expect(ran.filter((file) => /[abcd]\.test/.test(file))).toHaveLength(2);
      expect(ran.filter((file) => file.includes("n.test"))).toHaveLength(1);
    });
  },
);

test.for<[string, Break["steps"][number], Run]>([
  [
    "a Vitest run of the laws' own files runs only the laws, their special characters read as text",
    {
      run: { tool: "vitest", files: ["tests/a.test.ts"] },
      expect: {
        fail: [
          { file: "tests/a.test.ts", test: "takes (a)" },
          { file: "tests/a.test.ts", test: "takes b" },
        ],
      },
    },
    {
      tool: "vitest",
      files: ["tests/a.test.ts"],
      testNamePattern: "\\x74akes(?: > | )\\(a\\)|\\x74akes(?: > | )b",
    },
  ],
  [
    "an e2e run of the law's own file runs only the law",
    {
      run: { tool: "e2e", files: ["tests/a.e2e.ts"], seed: 7 },
      expect: { fail: [{ file: "tests/a.e2e.ts", test: "opens" }] },
    },
    { tool: "e2e", files: ["tests/a.e2e.ts"], seed: 7, grep: RegExp.escape("opens") },
  ],
  [
    "a run that must show the tests of another file passing stays whole",
    {
      run: { tool: "vitest", files: ["tests/a.test.ts", "tests/b.test.ts"] },
      expect: { fail: [{ file: "tests/a.test.ts", test: "opens" }], othersPass: true },
    },
    { tool: "vitest", files: ["tests/a.test.ts", "tests/b.test.ts"] },
  ],
  [
    "a run with a file no law names stays whole, since the law can read what that file leaves",
    {
      run: { tool: "vitest", files: ["tests/a.test.ts", "tests/b.test.ts"] },
      expect: { fail: [{ file: "tests/a.test.ts", test: "opens" }] },
    },
    { tool: "vitest", files: ["tests/a.test.ts", "tests/b.test.ts"] },
  ],
  [
    "a run that names its own tests keeps them",
    {
      run: { tool: "e2e", files: ["tests/a.e2e.ts"], grep: "cold" },
      expect: { fail: [{ file: "tests/a.e2e.ts", test: "opens" }] },
    },
    { tool: "e2e", files: ["tests/a.e2e.ts"], grep: "cold" },
  ],
])(
  "of a break's step, %s",
  { tags: ["rule:skill-break-runs-its-laws"] },
  async ([, step, expected]) => {
    await inTemporaryTree({ "src/code.ts": "export const value = 1;\n" }, async (directory) => {
      const git = (args: readonly string[]) => gitInScratchRepository(directory, args);
      git(["init"]);
      git(["add", "."]);
      git(["commit", "-m", "chore: init"]);
      const ran: Run[] = [];

      await runSkillsInWorktrees({
        repoRoot: directory,
        skills: [
          {
            skill: "verify-scratch",
            checks: skillChecks({ run: [], breaks: [{ ...breakOf("a"), steps: [step] }] }),
          },
        ],
        mode: "breaks",
        jobs: 1,
        execute: (run) => {
          ran.push(run);
          return failed;
        },
      });

      expect(ran).toEqual([expected]);
    });
  },
);
