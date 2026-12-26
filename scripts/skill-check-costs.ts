import { checkSeconds } from "#/scripts/skill-check-seconds.ts";
import type { Run, SkillChecks } from "#/scripts/skill-checks.ts";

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
  besideTests = false,
): CostedTask[] {
  const quick = run.flatMap((step, order) => {
    if (besideTests && repeatsATest(step)) return [];
    const key = `run:${order + 1}`;
    const estimate = stepCost[step.tool] * quickRunFactor * secondsPerEstimate;
    return [{ key, order, cost: measured[key] ?? estimate }];
  });
  const broken = breaks.map((entry, index) => {
    const key = `break:${entry.name}`;
    const estimate =
      entry.steps.reduce((sum, { run: step }) => sum + stepCost[step.tool], 0) * secondsPerEstimate;
    return { key, order: run.length + index, cost: measured[key] ?? estimate };
  });
  return [...quick, ...broken];
}

export function shardsOf(
  skill: string,
  checks: SkillChecks,
  measured?: Measured,
  besideTests?: boolean,
): number {
  const tasks = costedTasks(skill, checks, measured, besideTests);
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

export function shardLoads(
  skill: string,
  checks: SkillChecks,
  measured?: Measured,
  besideTests?: boolean,
): number[] {
  const tasks = costedTasks(skill, checks, measured, besideTests);
  const count = shardsOf(skill, checks, measured, besideTests);
  return Array.from({ length: count }, (_, index) =>
    tasksOfShard(tasks, { index: index + 1, count }).reduce((sum, task) => sum + task.cost, 0),
  );
}
