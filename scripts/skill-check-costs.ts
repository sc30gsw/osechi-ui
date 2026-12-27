import { isDeepStrictEqual } from "node:util";
import { checkSeconds } from "#/scripts/skill-check-seconds.ts";
import type { Run, SkillChecks } from "#/scripts/skill-checks.ts";
import type { NeededShard } from "#/scripts/skill-receipt.ts";

export type Shard = { readonly index: number; readonly count: number };

type CostedTask = {
  readonly key: string;
  readonly order: number;
  readonly cost: number;
};

type Measured = Readonly<Record<string, number>>;

const stepCost: Record<Run["tool"], number> = { e2e: 3, vitest: 2, check: 1, tlc: 1 };
const quickRunFactor = 3;
export const secondsPerEstimate = 20;
export const shardSecondsTarget = 600;

export function repeatsATest(run: Run): boolean {
  return (run.tool === "vitest" || run.tool === "e2e") && run.seed === undefined;
}

export function costedTasks(
  skill: string,
  { run, breaks }: SkillChecks,
  measured: Measured = checkSeconds[skill] ?? {},
): CostedTask[] {
  const quick = run.map((step, order) => {
    const key = `run:${order + 1}`;
    const estimate = stepCost[step.tool] * quickRunFactor * secondsPerEstimate;
    return { key, order, cost: measured[key] ?? estimate };
  });
  const broken = breaks.map((entry, index) => {
    const key = `break:${entry.name}`;
    const estimate =
      entry.steps.reduce((sum, { run: step }) => sum + stepCost[step.tool], 0) * secondsPerEstimate;
    return { key, order: run.length + index, cost: measured[key] ?? estimate };
  });
  return [...quick, ...broken];
}

export function tasksBesideTests<T extends { readonly order: number }>(
  tasks: readonly T[],
  { run }: SkillChecks,
): T[] {
  return tasks.filter(({ order }) => {
    const step = run[order];
    return step === undefined || !repeatsATest(step);
  });
}

export function shardCountOf(tasks: readonly CostedTask[]): number {
  const seconds = tasks.reduce((sum, task) => sum + task.cost, 0);
  return Math.max(1, Math.min(tasks.length, Math.round(seconds / shardSecondsTarget)));
}

export function tasksOfShard<T extends { readonly order: number; readonly cost: number }>(
  tasks: readonly T[],
  { index, count }: Shard,
): T[] {
  const loads = Array.from({ length: count }, () => 0);
  const owner = new Map<T, number>();
  for (const task of [...tasks].sort((a, b) => b.cost - a.cost || a.order - b.order)) {
    const lightest = loads.indexOf(Math.min(...loads));
    loads[lightest] += task.cost;
    owner.set(task, lightest + 1);
  }
  return tasks.filter((task) => owner.get(task) === index);
}

export type PlannedCheck = { readonly skill: string; readonly checks: SkillChecks };

export type SkillPlan = {
  readonly skill: string;
  readonly tasks: readonly CostedTask[];
  readonly needs: readonly NeededShard[];
};

type SharedRun = { readonly run: Run; readonly plan: SkillPlan; readonly order: number };

function shardHolding({ skill, tasks }: SkillPlan, order: number): NeededShard {
  const shards = shardCountOf(tasks);
  const shard = Array.from({ length: shards }, (_, index) => index + 1).find((index) =>
    tasksOfShard(tasks, { index, count: shards }).some((task) => task.order === order),
  );
  if (shard === undefined) throw new Error(`${skill} has no shard that holds run ${order + 1}.`);
  return { skill, shard, shards };
}

function uniqueShards(needs: readonly NeededShard[]): NeededShard[] {
  return needs.filter((need, index) => {
    return needs.findIndex((other) => isDeepStrictEqual(other, need)) === index;
  });
}

export function plansOf(skills: readonly PlannedCheck[], besideTests: boolean): SkillPlan[] {
  const planned: SharedRun[] = [];
  return [...skills]
    .sort((left, right) => left.skill.localeCompare(right.skill))
    .map(({ skill, checks }) => {
      const all = costedTasks(skill, checks);
      const asked = besideTests ? tasksBesideTests(all, checks) : all;
      const sharedBy = ({ order }: CostedTask) =>
        planned.find(({ run }) => isDeepStrictEqual(run, checks.run[order]));
      const shared = asked.flatMap((task) => sharedBy(task) ?? []);
      const plan: SkillPlan = {
        skill,
        tasks: asked.filter((task) => sharedBy(task) === undefined),
        needs: uniqueShards(shared.map(({ plan: holder, order }) => shardHolding(holder, order))),
      };
      for (const { order } of plan.tasks) {
        const run = checks.run[order];
        if (run !== undefined) planned.push({ run, plan, order });
      }
      return plan;
    });
}

export function shardLoads(tasks: readonly CostedTask[]): number[] {
  const count = shardCountOf(tasks);
  return Array.from({ length: count }, (_, index) =>
    tasksOfShard(tasks, { index: index + 1, count }).reduce((sum, task) => sum + task.cost, 0),
  );
}
