import { expect, test } from "vite-plus/test";
import {
  budgetProblems,
  ciTimeBudgetSeconds,
  secondsBetween,
  type JobTiming,
} from "#/scripts/ci-time-budgets.ts";

function job(name: string, seconds: number): JobTiming {
  const startedAt = "2026-12-20T07:48:56Z";
  const completedAt = new Date(Date.parse(startedAt) + seconds * 1000)
    .toISOString()
    .replace(".000Z", "Z");
  return { name, startedAt, completedAt };
}

function jobsAtBudget(): JobTiming[] {
  return Object.entries(ciTimeBudgetSeconds).map(([name, seconds]) => job(name, seconds));
}

test(
  "each CI time budget is 1.2 times the job median of the six successful main runs, rounded up to 10 seconds",
  { tags: ["rule:ci-time-budget"] },
  () => {
    expect(ciTimeBudgetSeconds).toEqual({
      static: 50,
      "test (1)": 430,
      "test (2)": 420,
      "test (3)": 640,
      "test (4)": 380,
      "test (5)": 420,
      stories: 760,
      "e2e (e2e:run, chromium, --target chromium --shard 1/2 --workers 2)": 220,
      "e2e (e2e:run, chromium, --target chromium --shard 2/2 --workers 2)": 540,
      "e2e (e2e:run, firefox, --target firefox --shard 1/2 --workers 2)": 310,
      "e2e (e2e:run, firefox, --target firefox --shard 2/2 --workers 2)": 700,
      "e2e (e2e:run, webkit, --target webkit --shard 1/2 --workers 2)": 290,
      "e2e (e2e:run, webkit, --target webkit --shard 2/2 --workers 2)": 580,
      "e2e (e2e:dev, chromium firefox webkit)": 170,
      "e2e (e2e:agents, chromium firefox webkit)": 320,
      "e2e (e2e:storybook, chromium, --target chromium)": 350,
      "e2e (e2e:storybook, firefox, --target firefox)": 450,
      "e2e (e2e:storybook, webkit, --target webkit)": 440,
      "e2e (e2e:stylex, chromium firefox webkit)": 110,
      storybook: 60,
      verify: 20,
    });
  },
);

test(
  "job duration is started_at to completed_at in whole seconds, and a job at its budget passes",
  { tags: ["rule:ci-time-budget"] },
  () => {
    expect(secondsBetween("2026-12-20T07:48:56Z", "2026-12-20T07:49:16Z")).toBe(20);
    expect(budgetProblems(jobsAtBudget())).toEqual([]);
  },
);

test(
  "a job over its budget, a job with no budget, and a missing job each fail by name",
  { tags: ["rule:ci-time-budget"] },
  () => {
    const over = jobsAtBudget().map((entry) =>
      entry.name === "stories" ? job("stories", ciTimeBudgetSeconds.stories + 1) : entry,
    );
    expect(budgetProblems(over)).toEqual(["stories: 761 s is over the budget of 760 s."]);

    const unknown = [...jobsAtBudget(), job("extra", 1)];
    expect(budgetProblems(unknown)).toEqual(["extra: no CI time budget."]);

    const missing = jobsAtBudget().filter((entry) => entry.name !== "verify");
    expect(budgetProblems(missing)).toEqual(["verify: missing from the run."]);
  },
);
