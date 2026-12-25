import { events, pullRequestEvent, pushEvent } from "#/tests/support/triggers.ts";

const ownRunEvents = ["schedule", "workflow_dispatch"] as const;
type OwnRunEvent = (typeof ownRunEvents)[number];

export type Run =
  | { event: "pull_request"; action: string; id: number; number: number }
  | { event: "push" | OwnRunEvent; id: number };

type Value = string | number | boolean | undefined;

type Concurrency = { group: string; cancel: boolean };

const expression = /\$\{\{([\s\S]*?)\}\}/g;
const wholeExpression = /^\s*\$\{\{((?:(?!\}\})[\s\S])*)\}\}\s*$/;
const literal = /^'([^']*)'$/;
const equality = /^(.+?)\s*==\s*(.+)$/;

export const closingWorkflows: Record<string, string> = {
  ".github/workflows/retarget-children.yml":
    "it runs once when a pull request closes and checks no head, so a group would only make a second closing of another pull request wait for the first",
  ".github/workflows/merged-head.yml":
    "it runs once when a pull request merges and reads the branch tip then, so a group would only make a second merge of another pull request wait for the first",
  ".github/workflows/cancel-closed-runs.yml":
    "it runs once when a pull request closes and checks no head, and a group that cancelled it would stop the job that cancels the runs",
};

function contextOf(workflowName: string, run: Run): Record<string, Value> {
  return {
    "github.workflow": workflowName,
    "github.event_name": run.event,
    "github.event.action": run.event === "pull_request" ? run.action : undefined,
    "github.event.pull_request.number": run.event === "pull_request" ? run.number : undefined,
    "github.run_id": run.id,
    "github.ref":
      run.event === "pull_request" ? `refs/pull/${run.number}/merge` : "refs/heads/main",
  };
}

function operand(text: string, context: Record<string, Value>): Value {
  const trimmed = text.trim();
  const quoted = literal.exec(trimmed);
  if (quoted !== null) return quoted[1];
  const compared = equality.exec(trimmed);
  if (compared !== null) {
    const [left, right] = [compared[1], compared[2]].map((side) => operand(side ?? "", context));
    return String(left ?? "").toLowerCase() === String(right ?? "").toLowerCase();
  }
  if (!(trimmed in context)) {
    throw new Error(
      `the concurrency expression reads ${trimmed}, which tests/support/workflow-concurrency.ts does not model.`,
    );
  }
  return context[trimmed];
}

function allOf(text: string, context: Record<string, Value>): Value {
  const values: Value[] = [];
  for (const part of text.split("&&")) {
    values.push(operand(part, context));
    if (!values.at(-1)) break;
  }
  return values.at(-1);
}

function evaluate(text: string, context: Record<string, Value>): Value {
  const values = text.split("||").map((part) => allOf(part, context));
  return values.find(Boolean) ?? values.at(-1);
}

function render(template: unknown, context: Record<string, Value>): Value {
  if (typeof template !== "string") return typeof template === "boolean" ? template : undefined;
  const whole = wholeExpression.exec(template);
  if (whole !== null) return evaluate(whole[1] ?? "", context);
  return template.replace(expression, (_, inside: string) =>
    String(evaluate(inside, context) ?? ""),
  );
}

function concurrencyOf(
  workflow: Record<string, unknown>,
  workflowName: string,
  run: Run,
): Concurrency | undefined {
  const declared = workflow.concurrency;
  if (declared === undefined) return undefined;
  const context = contextOf(workflowName, run);
  if (typeof declared === "string") {
    return { group: String(render(declared, context)), cancel: false };
  }
  const { group, "cancel-in-progress": cancel } = Object(declared);
  return { group: String(render(group, context)), cancel: render(cancel, context) === true };
}

export function runGroup(
  workflow: Record<string, unknown>,
  workflowName: string,
  run: Run,
): string | undefined {
  return concurrencyOf(workflow, workflowName, run)?.group;
}

type Resolve = (run: Run) => Concurrency | undefined;

function pullRequestProblems(concurrency: Resolve, workflowName: string): string[] {
  const pushed = concurrency({ event: "pull_request", action: "synchronize", id: 2, number: 7 });
  if (pushed === undefined) {
    return [
      `the ${workflowName} workflow runs on a pull request and sets no concurrency, so each push to a pull request starts a run beside the runs of the heads it replaced.`,
    ];
  }
  const earlier = concurrency({ event: "pull_request", action: "opened", id: 1, number: 7 });
  const other = concurrency({ event: "pull_request", action: "synchronize", id: 3, number: 8 });
  const problems: string[] = [];
  if (!pushed.group.includes(workflowName)) {
    problems.push(
      `the ${workflowName} workflow's group does not hold the workflow's name, so another workflow may put the same pull request in the same group.`,
    );
  }
  if (earlier?.group !== pushed.group || !pushed.cancel) {
    problems.push(
      `a push to a pull request does not cancel the earlier run of the ${workflowName} workflow, so the run of a replaced head keeps running.`,
    );
  }
  if (pushed.group === other?.group) {
    problems.push(
      `the ${workflowName} workflow gives pull requests 7 and 8 the same group, so a push to one can cancel the run of the other.`,
    );
  }
  for (const action of ["edited", "reopened"]) {
    const same = concurrency({ event: "pull_request", action, id: 4, number: 7 });
    if (same?.cancel && same.group === pushed.group) {
      problems.push(
        `the ${action} event cancels the run in progress of the ${workflowName} workflow on the head that is still current, so the checks of that head end cancelled until the next run reports.`,
      );
    }
  }
  return problems;
}

function pushProblems(
  concurrency: Resolve,
  workflowName: string,
  triggers: readonly string[],
): string[] {
  const first = concurrency({ event: "push", id: 5 });
  if (first === undefined) return [];
  const second = concurrency({ event: "push", id: 6 });
  const replaceable = ownRunEvents.filter(
    (event) => triggers.includes(event) && concurrency({ event, id: 7 })?.group === first.group,
  );
  return [
    ...(first.group === second?.group
      ? []
      : [
          `two pushes to main in the ${workflowName} workflow do not share a group, so the runs of older commits wait beside the run of the newest.`,
        ]),
    ...(first.cancel
      ? [
          `a push to main cancels the run in progress of the ${workflowName} workflow, so frequent merges leave no run of main finished.`,
        ]
      : []),
    ...replaceable.map(
      (event) =>
        `the ${event} run of the ${workflowName} workflow shares the group of the pushes to main, so a merge can replace it while it waits.`,
    ),
  ];
}

export function supersededRunProblems(
  workflow: Record<string, unknown>,
  workflowName: string,
): string[] {
  const triggers = events(workflow.on);
  const onPullRequest = triggers.includes(pullRequestEvent);
  const onPush = triggers.includes(pushEvent);
  if (workflow.concurrency !== undefined && !onPullRequest && !onPush) {
    return [
      `the ${workflowName} workflow runs on neither a pull request nor a push and sets concurrency, which this check does not model; remove it.`,
    ];
  }
  const concurrency: Resolve = (run) => concurrencyOf(workflow, workflowName, run);
  const pullRequest = onPullRequest ? pullRequestProblems(concurrency, workflowName) : [];
  return onPush
    ? [...pullRequest, ...pushProblems(concurrency, workflowName, triggers)]
    : pullRequest;
}
