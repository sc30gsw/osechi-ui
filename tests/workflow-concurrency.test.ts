import { expect, test } from "vite-plus/test";
import { events, pullRequestEvent } from "#/tests/support/triggers.ts";
import {
  closingWorkflows,
  type Run,
  runGroup,
  supersededRunProblems,
} from "#/tests/support/workflow-concurrency.ts";
import { type Workflow, workflowAt } from "#/tests/support/workflows.ts";
import { workflowFiles } from "#/tests/support/workspace.ts";

const pullRequestRun = (id: number, number: number): Run => ({
  event: "pull_request",
  action: "synchronize",
  id,
  number,
});
const pushRun = (id: number): Run => ({ event: "push", id });

const workflowsOnAPullRequest = workflowFiles.filter((file) =>
  events(workflowAt(file).on).includes(pullRequestEvent),
);
const headChecks = workflowsOnAPullRequest.filter((file) => !(file in closingWorkflows));

function nameOf(file: string, workflow: Workflow): string {
  return typeof workflow.name === "string" ? workflow.name : file;
}

test(
  "every workflow that checks a pull request's head cancels the run of a head a push replaced, never a run in progress that an edit or a reopening of the current head would cancel or a run of another pull request, and a push to main replaces only the waiting run of an earlier push",
  { tags: ["rule:workflow-superseded-run-cancelled"] },
  () => {
    expect(headChecks).not.toEqual([]);
    const problems = headChecks.flatMap((file) => {
      const workflow = workflowAt(file);
      return supersededRunProblems(workflow, nameOf(file, workflow)).map(
        (problem) => `${file}: ${problem}`,
      );
    });
    expect(problems).toEqual([]);
  },
);

test(
  "no two workflows put the same pull request in one group, so one never cancels the other",
  { tags: ["rule:workflow-superseded-run-cancelled"] },
  () => {
    const groups = headChecks.map((file) => {
      const workflow = workflowAt(file);
      return runGroup(workflow, nameOf(file, workflow), pullRequestRun(1, 7));
    });
    expect(groups.every((group) => group !== undefined)).toBe(true);
    expect(new Set(groups).size).toBe(groups.length);
  },
);

test.for(Object.entries(closingWorkflows))(
  "%s sets no concurrency, because %s",
  { tags: ["rule:workflow-superseded-run-cancelled"] },
  ([file]) => {
    expect(workflowFiles).toContain(file);
    expect(workflowAt(file)).not.toHaveProperty("concurrency");
  },
);

const cancelling = {
  name: "Check",
  on: { pull_request: null },
  concurrency: {
    group: "${{ github.workflow }}-${{ github.event.pull_request.number }}",
    "cancel-in-progress": "${{ github.event.action == 'synchronize' }}",
  },
};

const alsoOnMain = {
  ...cancelling,
  on: { pull_request: null, push: { branches: ["main"] } },
  concurrency: {
    group:
      "${{ github.workflow }}-${{ github.event.pull_request.number || github.event_name == 'push' && 'main' || github.run_id }}",
    "cancel-in-progress": "${{ github.event.action == 'synchronize' }}",
  },
};

const refused: [string, Record<string, unknown>, string][] = [
  [
    "no concurrency",
    { name: "Check", on: "pull_request" },
    "sets no concurrency, so each push to a pull request starts a run beside the runs of the heads it replaced",
  ],
  [
    "a group that never cancels in progress",
    { ...cancelling, concurrency: { ...cancelling.concurrency, "cancel-in-progress": false } },
    "a push to a pull request does not cancel the earlier run",
  ],
  [
    "a group of the workflow alone, which makes one pull request cancel another",
    {
      ...cancelling,
      concurrency: { ...cancelling.concurrency, group: "${{ github.workflow }}" },
    },
    "gives pull requests 7 and 8 the same group",
  ],
  [
    "a group with a run id, which never meets the run it replaces",
    { ...cancelling, concurrency: { ...cancelling.concurrency, group: "${{ github.run_id }}" } },
    "a push to a pull request does not cancel the earlier run",
  ],
  [
    "a cancel on every event, which an edit sets off on the current head",
    { ...cancelling, concurrency: { ...cancelling.concurrency, "cancel-in-progress": true } },
    "the edited event cancels the run",
  ],
  [
    "a cancel on every event, which a reopening sets off on the current head",
    { ...cancelling, concurrency: { ...cancelling.concurrency, "cancel-in-progress": true } },
    "the reopened event cancels the run",
  ],
  [
    "a group that holds no workflow name",
    {
      ...cancelling,
      concurrency: { ...cancelling.concurrency, group: "${{ github.event.pull_request.number }}" },
    },
    "does not hold the workflow's name",
  ],
  [
    "a concurrency on a workflow that runs on a schedule",
    {
      name: "Weekly",
      on: { schedule: [{ cron: "0 0 * * 1" }] },
      concurrency: cancelling.concurrency,
    },
    "runs on neither a pull request nor a push",
  ],
  [
    "a group that gives each push to main its own",
    {
      ...alsoOnMain,
      concurrency: {
        ...alsoOnMain.concurrency,
        group: "${{ github.workflow }}-${{ github.event.pull_request.number || github.run_id }}",
      },
    },
    "two pushes to main",
  ],
  [
    "a group that the daily run shares with the pushes to main",
    {
      ...alsoOnMain,
      on: { ...alsoOnMain.on, schedule: [{ cron: "0 12 * * *" }] },
      concurrency: { ...alsoOnMain.concurrency, group: "${{ github.workflow }}-${{ github.ref }}" },
    },
    "the schedule run of the Check workflow shares the group",
  ],
  [
    "a group that a run started by hand shares with the pushes to main",
    {
      ...alsoOnMain,
      on: { ...alsoOnMain.on, workflow_dispatch: null },
      concurrency: { ...alsoOnMain.concurrency, group: "${{ github.workflow }}-${{ github.ref }}" },
    },
    "the workflow_dispatch run of the Check workflow shares the group",
  ],
  [
    "a cancel that a push to main sets off",
    {
      ...alsoOnMain,
      concurrency: {
        ...alsoOnMain.concurrency,
        "cancel-in-progress":
          "${{ github.event_name == 'push' || github.event.action == 'synchronize' }}",
      },
    },
    "a push to main cancels the run in progress",
  ],
];

test.for(refused)("the superseded-run rule refuses %s", ([, workflow, problem]) => {
  expect(supersededRunProblems(workflow, "Check").join("\n")).toContain(problem);
});

test("the superseded-run rule refuses a name it cannot model instead of passing it", () => {
  const unknown = {
    ...cancelling,
    concurrency: { ...cancelling.concurrency, group: "${{ github.head_ref }}" },
  };
  expect(() => supersededRunProblems(unknown, "Check")).toThrow("github.head_ref");
});

test.for([
  ["a workflow on pull requests alone", cancelling],
  ["a workflow on pull requests and on pushes to main", alsoOnMain],
] as const)("the superseded-run rule passes %s", ([, workflow]) => {
  expect(supersededRunProblems(workflow, "Check")).toEqual([]);
});

test("two runs on pushes to main share a group that no pull request shares", () => {
  expect(runGroup(alsoOnMain, "Check", pushRun(1))).toBe(runGroup(alsoOnMain, "Check", pushRun(2)));
  expect(runGroup(alsoOnMain, "Check", pushRun(1))).not.toBe(
    runGroup(alsoOnMain, "Check", pullRequestRun(2, 7)),
  );
});
