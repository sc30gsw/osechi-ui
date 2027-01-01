import { spawnSync } from "node:child_process";
import { expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/scripts/repository.ts";
import {
  askedNameOf,
  askedTextOf,
  receiptLinesOf,
  runSkillsInWorktrees,
} from "#/scripts/run-skill-checks.ts";
import {
  breaksAtOnce,
  costedTasks,
  plansOf,
  secondsPerEstimate,
  shardSecondsTarget,
  shardCountOf,
  tasksOfShard,
} from "#/scripts/skill-check-costs.ts";
import { skillChecks, type Observed, type Run } from "#/scripts/skill-checks.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const passed: Observed = { end: { kind: "exited", code: 0 }, output: "", tests: [] };

function breakOf(name: string) {
  return {
    name,
    why: "A shard test.",
    edits: [{ file: "src/code.ts", replace: "value = 1", with: "value = 2" }],
    steps: [
      {
        run: { tool: "vitest" as const, files: [`tests/${name}.test.ts`] },
        expect: { fail: [{ file: `tests/${name}.test.ts`, test: "checks value" }] },
      },
    ],
  };
}

test(
  "a skill is asked for whole by its name, or as one shard by its index out of its count, and nothing else",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    expect(askedNameOf("verify-a")).toEqual({ skill: "verify-a" });
    const shard = { index: 2, count: 4 };
    expect(askedTextOf("verify-a", shard)).toBe("verify-a:2/4");
    expect(askedNameOf("verify-a:2/4")).toEqual({ skill: "verify-a", shard });
    for (const value of ["", "0/3", "4/3", "3", "a/b", "1/", "/2", "1/2/3", "-1/2", "1/2:1/2"]) {
      expect(() => askedNameOf(`verify-a:${value}`), value).toThrow("A shard is <index>/<count>");
    }
  },
);

test(
  "a task costs its measured seconds when the table has its key, else its estimate in seconds, and a break costs its share of a machine that runs several breaks at once",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    const checks = skillChecks({ run: [{ tool: "check" }], breaks: [breakOf("a"), breakOf("b")] });
    expect(costedTasks("verify-cost", checks, {})).toEqual([
      { key: "run:1", order: 0, cost: 3 * secondsPerEstimate },
      { key: "break:a", order: 1, cost: (2 * secondsPerEstimate) / breaksAtOnce },
      { key: "break:b", order: 2, cost: (2 * secondsPerEstimate) / breaksAtOnce },
    ]);
    expect(costedTasks("verify-cost", checks, { "run:1": 7, "break:b": 91 })).toEqual([
      { key: "run:1", order: 0, cost: 7 },
      { key: "break:a", order: 1, cost: (2 * secondsPerEstimate) / breaksAtOnce },
      { key: "break:b", order: 2, cost: 91 / breaksAtOnce },
    ]);
  },
);

test(
  "a skill is split into one shard per target seconds of the machine time its checks take, at least one and never more than its tasks",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    expect(shardCountOf(costedTasks("verify-cost", skillChecks({ run: [], breaks: [] })))).toBe(1);
    const checks = skillChecks({
      run: [{ tool: "check" }],
      breaks: Array.from({ length: 5 }, (_, index) => breakOf(`b${index}`)),
    });
    const seconds = (each: number) =>
      Object.fromEntries(
        ["run:1", ...Array.from({ length: 5 }, (_, index) => `break:b${index}`)].map((key) => [
          key,
          key === "run:1" ? each : each * breaksAtOnce,
        ]),
      );
    expect(shardCountOf(costedTasks("verify-cost", checks, seconds(shardSecondsTarget / 6)))).toBe(
      1,
    );
    expect(shardCountOf(costedTasks("verify-cost", checks, seconds(shardSecondsTarget / 2)))).toBe(
      3,
    );
    expect(shardCountOf(costedTasks("verify-cost", checks, seconds(shardSecondsTarget)))).toBe(6);
    expect(shardCountOf(costedTasks("verify-cost", checks, seconds(shardSecondsTarget * 50)))).toBe(
      6,
    );
  },
);

test(
  "the shards of a task list own every task exactly once, whatever the count, and the costs stay even",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    const tasks = [9, 2, 2, 2, 5, 1, 1, 7, 3, 2].map((cost, order) => ({ cost, order }));
    for (const count of [1, 2, 3, 4, 12]) {
      const owned = Array.from({ length: count }, (_, index) =>
        tasksOfShard(tasks, { index: index + 1, count }),
      );
      expect(
        owned
          .flat()
          .map((task) => task.order)
          .sort((a, b) => a - b),
      ).toEqual(tasks.map((task) => task.order));
    }
    const loads = [1, 2, 3].map((index) =>
      tasksOfShard(tasks, { index, count: 3 }).reduce((sum, task) => sum + task.cost, 0),
    );
    expect(Math.max(...loads) - Math.min(...loads)).toBeLessThanOrEqual(2);
  },
);

test(
  "the shards of a run execute each quick run and break once between them, and a shard that owns none runs nothing",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree({ "src/code.ts": "export const value = 1;\n" }, async (directory) => {
      const git = (args: readonly string[]) => gitInScratchRepository(directory, args);
      git(["init"]);
      git(["add", "."]);
      git(["commit", "-m", "chore: init"]);
      const checks = skillChecks({
        run: [{ tool: "check" }],
        breaks: [breakOf("a"), breakOf("b"), breakOf("c")],
      });
      const files: string[] = [];
      for (const index of [1, 2, 3, 4, 5]) {
        const ran: string[] = [];
        await runSkillsInWorktrees({
          repoRoot: directory,
          skills: [{ skill: "verify-shard", checks, shard: { index, count: 5 } }],
          mode: "all",
          jobs: 1,
          execute: (run) => {
            ran.push(run.tool === "vitest" ? (run.files[0] ?? "") : run.tool);
            return passed;
          },
        });
        files.push(...ran);
        if (index === 5) expect(ran).toEqual([]);
      }
      expect(files.sort()).toEqual(
        ["check", "tests/a.test.ts", "tests/b.test.ts", "tests/c.test.ts"].sort(),
      );
    });
  },
);

test(
  "a shard owns the same checks whatever the mode, so a failed shard reruns with only its quick runs or only its breaks",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree({ "src/code.ts": "export const value = 1;\n" }, async (directory) => {
      const git = (args: readonly string[]) => gitInScratchRepository(directory, args);
      git(["init"]);
      git(["add", "."]);
      git(["commit", "-m", "chore: init"]);
      const checks = skillChecks({
        run: [{ tool: "check" }],
        breaks: ["a", "b", "c", "d"].map(breakOf),
      });
      async function ranIn(mode: "all" | "run" | "breaks", index: number): Promise<string[]> {
        const ran: string[] = [];
        await runSkillsInWorktrees({
          repoRoot: directory,
          skills: [{ skill: "verify-modes", checks, shard: { index, count: 2 } }],
          mode,
          jobs: 1,
          execute: (run) => {
            ran.push(run.tool === "vitest" ? (run.files[0] ?? "") : run.tool);
            return passed;
          },
        });
        return ran.sort();
      }
      for (const index of [1, 2]) {
        const all = await ranIn("all", index);
        expect(await ranIn("run", index)).toEqual(all.filter((name) => name === "check"));
        expect(await ranIn("breaks", index)).toEqual(all.filter((name) => name !== "check"));
      }
    });
  },
);

test(
  "a run beside the tests leaves out only the unbroken test runs without a pinned seed, and its shards share what is left",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree({ "src/code.ts": "export const value = 1;\n" }, async (directory) => {
      const git = (args: readonly string[]) => gitInScratchRepository(directory, args);
      git(["init"]);
      git(["add", "."]);
      git(["commit", "-m", "chore: init"]);
      const checks = skillChecks({
        run: [
          { tool: "vitest", files: ["tests/repeated.test.ts"] },
          { tool: "check" },
          { tool: "e2e", files: ["repeated.e2e.ts"] },
          { tool: "vitest", files: ["tests/seeded.test.ts"], seed: 7 },
          { tool: "e2e", files: ["seeded.e2e.ts"], seed: 7 },
          { tool: "tlc", model: "formal/model.tla.ts" },
        ],
        breaks: [breakOf("a"), breakOf("b")],
      });
      const ran: string[] = [];
      for (const index of [1, 2, 3]) {
        await runSkillsInWorktrees({
          repoRoot: directory,
          skills: [{ skill: "verify-beside", checks, shard: { index, count: 3 } }],
          mode: "all",
          jobs: 1,
          besideTests: true,
          execute: (run) => {
            ran.push(run.tool === "vitest" || run.tool === "e2e" ? (run.files[0] ?? "") : run.tool);
            return passed;
          },
        });
      }
      expect(ran.sort()).toEqual(
        [
          "check",
          "seeded.e2e.ts",
          "tests/a.test.ts",
          "tests/b.test.ts",
          "tests/seeded.test.ts",
          "tlc",
        ].sort(),
      );
    });
  },
);

test(
  "of skills planned together, only the first runs a run they share, and a skill planned alone runs it itself",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree({ "src/code.ts": "export const value = 1;\n" }, async (directory) => {
      const git = (args: readonly string[]) => gitInScratchRepository(directory, args);
      git(["init"]);
      git(["add", "."]);
      git(["commit", "-m", "chore: init"]);
      const unseeded: Run = { tool: "vitest", files: ["tests/shared.test.ts"] };
      const seeded: Run = { ...unseeded, seed: 7 };
      const jobOf = (skill: string, own: string, run: readonly Run[]) => ({
        skill,
        checks: skillChecks({ run, breaks: [breakOf(own)] }),
      });
      const jobs = [
        jobOf("verify-c", "c", [seeded]),
        jobOf("verify-b", "b", [unseeded, seeded]),
        jobOf("verify-a", "a", [unseeded]),
      ];
      async function ranBy(skill: string, planned?: typeof jobs): Promise<string[]> {
        const ran: string[] = [];
        await runSkillsInWorktrees({
          repoRoot: directory,
          skills: jobs.filter((job) => job.skill === skill),
          mode: "all",
          ...(planned === undefined ? {} : { planned }),
          execute: (run) => {
            if (run.tool === "vitest") ran.push(`${run.files[0]} ${run.seed ?? "unseeded"}`);
            return passed;
          },
        });
        return ran.sort();
      }
      const shared = ["tests/shared.test.ts 7", "tests/shared.test.ts unseeded"];
      expect(await ranBy("verify-a", jobs)).toEqual(["tests/a.test.ts unseeded", shared[1]]);
      expect(await ranBy("verify-b", jobs)).toEqual(["tests/b.test.ts unseeded", shared[0]]);
      expect(await ranBy("verify-c", jobs)).toEqual(["tests/c.test.ts unseeded"]);
      expect(await ranBy("verify-b")).toEqual(["tests/b.test.ts unseeded", ...shared]);
      expect(plansOf(jobs, false).map(({ skill, needs }) => ({ skill, needs }))).toEqual([
        { skill: "verify-a", needs: [] },
        { skill: "verify-b", needs: ["verify-a"] },
        { skill: "verify-c", needs: ["verify-b"] },
      ]);
      await expect(
        ranBy(
          "verify-a",
          jobs.filter(({ skill }) => skill !== "verify-a"),
        ),
      ).rejects.toThrow("--planned does not name verify-a.");
    });
  },
);

test(
  "a joint plan is refused for a skill asked for whole, whose receipt could not name what the plan leaves out",
  {
    tags: ["rule:skill-checks-data-runner"],
  },
  () => {
    const run = spawnSync(
      process.execPath,
      [
        "scripts/run-skill-checks.ts",
        "verify-color-scheme:1/4",
        "verify-story-contract",
        "--planned",
        "verify-color-scheme",
      ],
      { cwd: repositoryRoot, encoding: "utf8" },
    );
    expect(run.status).toBe(1);
    expect(run.stderr).toContain("--planned takes each skill as <skill>:<index>/<count>");
  },
);

test(
  "one machine runs exactly the asked shard of each skill it takes, and a failure in one skill stays in its own result",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree({ "src/code.ts": "export const value = 1;\n" }, async (directory) => {
      const git = (args: readonly string[]) => gitInScratchRepository(directory, args);
      git(["init"]);
      git(["add", "."]);
      git(["commit", "-m", "chore: init"]);
      const checksOf = (skill: string, model: string) =>
        skillChecks({
          run: [{ tool: "tlc", model }],
          breaks: ["1", "2", "3"].map((name) => breakOf(`${skill}${name}`)),
        });
      const broken = checksOf("a", "formal/broken.tla.ts");
      const sound = skillChecks({
        run: [{ tool: "tlc", model: "formal/sound.tla.ts" }],
        breaks: [],
      });
      async function ranOn(indexes: readonly number[]): Promise<string[]> {
        const ran: string[] = [];
        for (const index of indexes) {
          await runSkillsInWorktrees({
            repoRoot: directory,
            skills: [
              { skill: "verify-a", checks: broken, shard: { index, count: 2 } },
              ...(index === 1
                ? [{ skill: "verify-b", checks: checksOf("b", "formal/b.tla.ts") }]
                : []),
            ],
            mode: "all",
            jobs: 2,
            execute: (run) => {
              ran.push(run.tool === "vitest" ? (run.files[0] ?? "") : run.tool);
              return passed;
            },
          });
        }
        return ran.sort();
      }
      expect(await ranOn([1, 2])).toEqual([
        ...["a1", "a2", "a3", "b1", "b2", "b3"].map((name) => `tests/${name}.test.ts`),
        "tlc",
        "tlc",
      ]);
      const results = await runSkillsInWorktrees({
        repoRoot: directory,
        skills: [
          { skill: "verify-a", checks: broken, shard: { index: 1, count: 1 } },
          { skill: "verify-b", checks: sound, shard: { index: 1, count: 1 } },
        ],
        mode: "run",
        execute: (run) =>
          run.tool === "tlc" && run.model === "formal/broken.tla.ts"
            ? { ...passed, end: { kind: "exited", code: 1 } }
            : passed,
      });
      expect(results.map(({ skill, ok }) => ({ skill, ok }))).toEqual([
        { skill: "verify-a", ok: false },
        { skill: "verify-b", ok: true },
      ]);
    });
  },
);

test.for([["--planned", "verify-color-scheme"], ["verify-color-scheme:1/4"], ["verify-form"]])(
  "a run of the affected skills refuses %j beside it",
  { tags: ["rule:skill-checks-data-runner"] },
  (beside) => {
    const run = spawnSync(
      process.execPath,
      ["scripts/run-skill-checks.ts", "--affected", "HEAD", ...beside],
      { cwd: repositoryRoot, encoding: "utf8" },
    );
    expect(run.status).toBe(1);
    expect(run.stderr).toContain("--affected names the skills itself");
  },
);

test(
  "each shard that passed gets a line of its own whatever its neighbours did, and the skills asked for whole share one line only when they all passed",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    const a = { skill: "verify-a", digest: "0123456789ab" };
    const b = { skill: "verify-b", digest: "fedcba987654" };
    const first = { index: 1, count: 2 };
    const shardOfA = "- Skill checks shard 1/2: verify-a 0123456789ab + verify-c";
    const passedA = { receipt: a, shard: first, needs: ["verify-c"] };
    expect(receiptLinesOf([passedA, { shard: first, needs: [] }])).toEqual([shardOfA]);
    expect(receiptLinesOf([{ shard: first, needs: [] }])).toEqual([]);
    expect(receiptLinesOf([passedA, { receipt: b, needs: [] }])).toEqual([
      shardOfA,
      "- Skill checks: verify-b fedcba987654",
    ]);
    expect(
      receiptLinesOf([
        { receipt: a, needs: [] },
        { receipt: b, needs: [] },
      ]),
    ).toEqual(["- Skill checks: verify-a 0123456789ab, verify-b fedcba987654"]);
    expect(receiptLinesOf([{ receipt: a, needs: [] }, { needs: [] }])).toEqual([]);
  },
);
