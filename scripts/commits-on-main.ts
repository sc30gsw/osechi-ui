import { field, numberOf, textOf } from "#/scripts/github-api.ts";

const judged: readonly unknown[] = ["success", "failure"];

export function lastJudgedHead(runs: unknown, ownRun: number): string | undefined {
  const entries = field(runs, "workflow_runs");
  if (!Array.isArray(entries)) throw new Error("GitHub's answer holds no list of runs.");
  const [last] = entries
    .filter((run) => field(run, "id") !== ownRun && judged.includes(field(run, "conclusion")))
    .sort(
      (a, b) => numberOf(field(b, "id"), "a run's id") - numberOf(field(a, "id"), "a run's id"),
    );
  return last === undefined ? undefined : textOf(field(last, "head_sha"), "a run's head");
}
