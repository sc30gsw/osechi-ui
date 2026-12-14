import { expect, test } from "vite-plus/test";
import { runSkillsInWorktrees, shardOf } from "#/scripts/run-skill-checks.ts";
import {
  costedTasks,
  secondsPerEstimate,
  shardSecondsTarget,
  shardsOf,
  tasksOfShard,
} from "#/scripts/skill-check-costs.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { engineNames, enginesToTarget } from "#/scripts/browser-engines.mjs";
import {
  importChecks,
  skillChecks,
  type Break,
  type Observed,
  type Run,
} from "#/scripts/skill-checks.ts";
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
  "a shard names its index out of its count and refuses anything else",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    expect(shardOf("2/4")).toEqual({ index: 2, count: 4 });
    expect(shardOf("1/1")).toEqual({ index: 1, count: 1 });
    for (const value of ["0/3", "4/3", "3", "a/b", "1/", "/2", "1/2/3", "-1/2"]) {
      expect(() => shardOf(value), value).toThrow("--shard requires <index>/<count>");
    }
  },
);

test(
  "a task costs its measured seconds when the table has its key, else its estimate in seconds",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    const checks = skillChecks({ run: [{ tool: "check" }], breaks: [breakOf("a"), breakOf("b")] });
    expect(costedTasks("verify-cost", checks, {})).toEqual([
      { key: "run:1", order: 0, cost: 3 * secondsPerEstimate },
      { key: "break:a", order: 1, cost: 2 * secondsPerEstimate },
      { key: "break:b", order: 2, cost: 2 * secondsPerEstimate },
    ]);
    expect(costedTasks("verify-cost", checks, { "run:1": 7, "break:b": 91 })).toEqual([
      { key: "run:1", order: 0, cost: 7 },
      { key: "break:a", order: 1, cost: 2 * secondsPerEstimate },
      { key: "break:b", order: 2, cost: 91 },
    ]);
  },
);

test(
  "a skill is split into one shard per target seconds of its checks, at least one and never more than its tasks",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    expect(shardsOf("verify-cost", skillChecks({ run: [], breaks: [] }))).toBe(1);
    const checks = skillChecks({
      run: [{ tool: "check" }],
      breaks: Array.from({ length: 5 }, (_, index) => breakOf(`b${index}`)),
    });
    const seconds = (each: number) =>
      Object.fromEntries(
        ["run:1", ...Array.from({ length: 5 }, (_, index) => `break:b${index}`)].map((key) => [
          key,
          each,
        ]),
      );
    expect(shardsOf("verify-cost", checks, seconds(shardSecondsTarget / 6))).toBe(1);
    expect(shardsOf("verify-cost", checks, seconds(shardSecondsTarget / 2))).toBe(3);
    expect(shardsOf("verify-cost", checks, seconds(shardSecondsTarget))).toBe(6);
    expect(shardsOf("verify-cost", checks, seconds(shardSecondsTarget * 50))).toBe(6);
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
          skills: [{ skill: "verify-shard", checks }],
          mode: "all",
          jobs: 1,
          shard: { index, count: 5 },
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
          skills: [{ skill: "verify-modes", checks }],
          mode,
          jobs: 1,
          shard: { index, count: 2 },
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

const targetOf = (run: Run) => (run.tool === "e2e" ? run.target : undefined);
const heavyE2e = (run: Run) => run.tool === "e2e" && run.grep === undefined;

async function formalTabs() {
  const checks = await importChecks(repositoryRoot, "verify-formal-tabs");
  const suffix = new RegExp(` in (${engineNames.join("|")})$`);
  const split = checks.breaks.filter(({ name }) => suffix.test(name));
  return { checks, engines: enginesToTarget(), suffix, split };
}

function stepsOf(variant: Break | undefined, tool: "e2e" | "other") {
  return (variant?.steps ?? []).filter(({ run }) => (run.tool === "e2e") === (tool === "e2e"));
}

test(
  "verify-formal-tabs gives each heavy e2e run one task for each engine",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    const { checks, engines } = await formalTabs();
    const heavy = checks.run.filter(heavyE2e);
    expect(heavy.length).toBeGreaterThan(0);
    expect(heavy.length % engines.length).toBe(0);
    expect(heavy.map(targetOf).every((target) => target !== undefined)).toBe(true);
  },
);

test(
  "verify-formal-tabs gives each heavy break one task for each engine, with the same edits and expectations, and its other steps in the first only",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    const { checks, engines, suffix, split } = await formalTabs();
    expect(split.length).toBeGreaterThan(0);
    for (const entry of split) {
      const base = entry.name.replace(suffix, "");
      const variants = engines.map((engine) =>
        checks.breaks.find(({ name }) => name === `${base} in ${engine}`),
      );
      expect(
        variants.every((variant) => variant !== undefined),
        base,
      ).toBe(true);
      for (const [index, variant] of variants.entries()) {
        expect(variant?.edits).toEqual(entry.edits);
        expect(stepsOf(variant, "e2e").map(({ run }) => targetOf(run))).toEqual(
          stepsOf(variant, "e2e").map(() => engines[index]),
        );
        if (index > 0) expect(stepsOf(variant, "other")).toEqual([]);
        expect(stepsOf(variant, "e2e").map(({ expect: expected }) => expected)).toEqual(
          stepsOf(variants[0], "e2e").map(({ expect: expected }) => expected),
        );
      }
    }
  },
);

test(
  "verify-formal-tabs leaves no heavy e2e step without an engine, and names only engines it targets",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    const { checks, engines, split } = await formalTabs();
    const unsplit = checks.breaks.filter(({ steps }) =>
      steps.some(({ run }) => heavyE2e(run) && targetOf(run) === undefined),
    );
    expect(unsplit.map(({ name }) => name)).toEqual([]);
    for (const { name } of split) {
      expect(
        engines.some((engine) => name.endsWith(` in ${engine}`)),
        name,
      ).toBe(true);
    }
  },
);
