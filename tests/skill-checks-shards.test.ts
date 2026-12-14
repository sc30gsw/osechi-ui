import { expect, test } from "vite-plus/test";
import {
  runSkillsInWorktrees,
  shardCostTarget,
  shardOf,
  shardsOf,
  skillCost,
  tasksOfShard,
} from "#/scripts/run-skill-checks.ts";
import { skillChecks, type Observed } from "#/scripts/skill-checks.ts";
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
  "a skill is split into one shard per target cost of its runs and breaks, at least one",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    expect(shardsOf(skillChecks({ run: [], breaks: [] }))).toBe(1);
    const light = skillChecks({ run: [{ tool: "check" }], breaks: [breakOf("a")] });
    expect(skillCost(light)).toBe(3 + 2);
    expect(shardsOf(light)).toBe(1);
    const heavy = skillChecks({
      run: [{ tool: "e2e", files: ["apps/playground/tests/x.e2e.ts"] }],
      breaks: Array.from({ length: 20 }, (_, index) => breakOf(`b${index}`)),
    });
    expect(skillCost(heavy)).toBe(9 + 40);
    expect(shardsOf(heavy)).toBe(Math.round(49 / shardCostTarget));
    expect(shardsOf(heavy)).toBe(2);
    const long = breakOf("long");
    const oneTask = skillChecks({
      run: [],
      breaks: [
        {
          ...long,
          steps: Array.from({ length: 20 }, () => long.steps[0] as (typeof long.steps)[number]),
        },
      ],
    });
    expect(skillCost(oneTask)).toBe(40);
    expect(shardsOf(oneTask)).toBe(1);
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
