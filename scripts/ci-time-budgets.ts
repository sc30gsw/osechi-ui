export const ciTimeBudgetSeconds: Readonly<Record<string, number>> = {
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
};

export type JobTiming = {
  name: string;
  startedAt: string;
  completedAt: string;
};

export function secondsBetween(startedAt: string, completedAt: string): number {
  const started = Date.parse(startedAt);
  const completed = Date.parse(completedAt);
  if (Number.isNaN(started) || Number.isNaN(completed)) {
    throw new Error(`Job times ${startedAt} to ${completedAt} are not dates.`);
  }
  return Math.floor((completed - started) / 1000);
}

export function budgetProblems(jobs: readonly JobTiming[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const job of jobs) {
    seen.add(job.name);
    const budget = ciTimeBudgetSeconds[job.name];
    if (budget === undefined) {
      problems.push(`${job.name}: no CI time budget.`);
      continue;
    }
    const seconds = secondsBetween(job.startedAt, job.completedAt);
    if (seconds > budget) {
      problems.push(`${job.name}: ${seconds} s is over the budget of ${budget} s.`);
    }
  }
  for (const name of Object.keys(ciTimeBudgetSeconds)) {
    if (!seen.has(name)) problems.push(`${name}: missing from the run.`);
  }
  return problems;
}
