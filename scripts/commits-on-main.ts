import { field, numberOf, textOf } from "#/scripts/github-api.ts";

type EarlierRun = { readonly id: number; readonly head: string };

function listIn(answer: unknown, name: string): readonly unknown[] {
  const list = field(answer, name);
  if (!Array.isArray(list)) throw new Error(`GitHub's answer holds no list of ${name}.`);
  return list;
}

export function earlierRuns(answer: unknown, ownRun: number): EarlierRun[] {
  return listIn(answer, "workflow_runs")
    .map((run) => ({
      id: numberOf(field(run, "id"), "a run's id"),
      head: textOf(field(run, "head_sha"), "a run's head"),
    }))
    .filter(({ id }) => id < ownRun)
    .sort((a, b) => b.id - a.id);
}

export function hasJudged(answer: unknown, check: string): boolean {
  return listIn(answer, "jobs").some((job) =>
    listIn(job, "steps").some((step) => {
      const conclusion = field(step, "conclusion");
      return (
        textOf(field(step, "name"), "a step's name").endsWith(
          `check-commits-on-main.ts ${check}`,
        ) &&
        (conclusion === "success" || conclusion === "failure")
      );
    }),
  );
}
