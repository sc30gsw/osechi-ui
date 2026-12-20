import { field, ghApiJson, numberOf, textOf } from "#/scripts/github-api.ts";
import { budgetProblems, type JobTiming } from "#/scripts/ci-time-budgets.ts";

function lastSuccessfulRunId(): number {
  const body = ghApiJson(
    "repos/{owner}/{repo}/actions/workflows/ci.yml/runs?branch=main&event=push&status=success&per_page=1",
  );
  const runs = field(body, "workflow_runs");
  if (!Array.isArray(runs) || runs.length === 0) {
    throw new Error("No successful ci.yml push run of main.");
  }
  return numberOf(field(runs[0], "id"), "the last successful run id");
}

function jobsOf(run: number): JobTiming[] {
  const body = ghApiJson(`repos/{owner}/{repo}/actions/runs/${run}/jobs?per_page=100`);
  const jobs = field(body, "jobs");
  if (!Array.isArray(jobs)) throw new Error(`Run ${run} gave no jobs list.`);
  return jobs.map((job, index) => ({
    name: textOf(field(job, "name"), `job ${index} name`),
    startedAt: textOf(field(job, "started_at"), `job ${index} started_at`),
    completedAt: textOf(field(job, "completed_at"), `job ${index} completed_at`),
  }));
}

const run = lastSuccessfulRunId();
const problems = budgetProblems(jobsOf(run));
if (problems.length > 0) {
  console.error(`Run ${run} is over the CI time budget:\n${problems.join("\n")}`);
  process.exitCode = 1;
} else {
  console.log(`Run ${run} holds every CI time budget.`);
}
