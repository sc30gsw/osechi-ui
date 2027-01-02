import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { parse as parseYaml } from "yaml";
import { supersededRunProblems } from "#/tests/support/workflow-concurrency.ts";
import { pnpmSettings } from "#/scripts/pnpm-settings.ts";
import { repositoryRoot } from "#/scripts/repository.ts";

export type Step = { run?: string; uses?: string; with?: Record<string, unknown> } & Record<
  string,
  unknown
>;

export type Job = { permissions?: unknown; secrets?: unknown; steps?: Step[] } & Record<
  string,
  unknown
>;

export type Workflow<On = unknown> = {
  on?: On;
  permissions?: unknown;
  jobs?: Record<string, Job>;
} & Record<string, unknown>;

export function workflowAt<On = unknown>(file: string): Workflow<On> {
  return parseYaml(readFileSync(join(repositoryRoot, file), "utf8")) as Workflow<On>;
}

export function jobsRunning(workflow: Workflow, script: string): string[] {
  return Object.entries(workflow.jobs ?? {}).flatMap(([name, job]) =>
    (job.steps ?? []).some((step) => step.run?.includes(script)) ? [name] : [],
  );
}

const keysOfAGateWorkflow = ["name", "on", "permissions", "concurrency", "jobs"];
const keysOfAGateJob = ["runs-on", "timeout-minutes", "steps", "permissions"];
const keysOfAStrategy = ["matrix", "fail-fast"];
const keysOfASetUpStep = ["uses", "with", "name"];
const keysOfTheGateStep = ["run", "name"];
type SetUpStep = {
  action: string;
  with: Record<string, unknown>;
  mayAlsoSet?: Record<string, unknown>;
};
const setUpVpAction = "voidzero-dev/setup-vp";

const checkoutStep: SetUpStep = {
  action: "actions/checkout",
  with: { "fetch-depth": 0 },
  mayAlsoSet: { "persist-credentials": false },
};

export function catalogVitePlus(): string {
  const pinned = pnpmSettings().catalog["vite-plus"];
  if (pinned === undefined) throw new Error("The catalog pins no vite-plus; pin the release.");
  return pinned;
}

export function actionOf(step: Step): string | undefined {
  return step.uses?.split("@")[0]?.toLowerCase();
}

const expression = /\$\{\{([\s\S]*?)\}\}/g;
const secretsContext = /(?<![\w.])secrets(?:\s*\.\s*(\w+))?/g;

export const permissionsLeftOut = "no permissions written out";

export function writeScopes(permissions: unknown): string[] {
  if (permissions === undefined) return [permissionsLeftOut];
  if (permissions === "read-all") return [];
  if (typeof permissions === "string") return [permissions];
  if (typeof permissions !== "object" || permissions === null || Array.isArray(permissions)) {
    return [JSON.stringify(permissions)];
  }
  return Object.entries(permissions).flatMap(([scope, access]) =>
    access === "read" || access === "none" ? [] : [`${scope}: ${String(access)}`],
  );
}

function stringsOf(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (typeof value !== "object" || value === null) return [];
  return [...Object.keys(value), ...Object.values(value).flatMap(stringsOf)];
}

export function secretsNamedIn(value: unknown): { read: string; name: string | undefined }[] {
  return stringsOf(value)
    .flatMap((text) => [...text.matchAll(expression)].map(([, inside]) => inside))
    .flatMap((inside) => [...inside.matchAll(secretsContext)])
    .map(([read, name]) => ({ read, name }));
}

function keysBeyond(part: object, allowed: readonly string[]): string[] {
  return Object.keys(part).filter((key) => !allowed.includes(key));
}

function describedStep(step: SetUpStep): string {
  const also = step.mayAlsoSet ? ` and, if it likes, ${JSON.stringify(step.mayAlsoSet)}` : "";
  return `${step.action} with ${JSON.stringify(step.with)}${also}`;
}

type RunBefore = string | { readonly run: string; readonly env: Record<string, unknown> };

type GateJobOptions = {
  checkoutWith?: Record<string, unknown>;
  env?: Record<string, unknown>;
  runsBeforeTheGate?: readonly RunBefore[];
  stepsAfterTheGate?: number;
  matrixProblems?: (matrix: unknown) => string[];
  skippedBy?: DecisionStep;
  onlyIf?: string;
  needs?: string;
  gateOutput?: string;
};

type DecisionStep = {
  id: string;
  command: string;
  env: Record<string, unknown>;
};

const keysOfADecisionStep = ["id", "run", "env", "name"];
const decidedAt = 2;

function validateGateOptions(options?: GateJobOptions): void {
  if (options?.env !== undefined && Object.keys(options.env).length === 0) {
    throw new Error("gateJobProblems: env must name at least one variable, or be omitted.");
  }
  if (options?.checkoutWith !== undefined) {
    const keys = Object.keys(options.checkoutWith);
    if (keys.length === 0) {
      throw new Error("gateJobProblems: checkoutWith must name at least one input, or be omitted.");
    }
    const reserved = { ...checkoutStep.mayAlsoSet, ...checkoutStep.with };
    const collided = keys.filter((key) => key in reserved);
    if (collided.length > 0) {
      throw new Error(
        `gateJobProblems: checkoutWith may not override ${collided.join(", ")}, which the shared checkout step fixes.`,
      );
    }
  }
}

function setUpStepsWith(pinned: string, options?: GateJobOptions): readonly SetUpStep[] {
  const checkout = options?.checkoutWith
    ? { ...checkoutStep, with: { ...checkoutStep.with, ...options.checkoutWith } }
    : checkoutStep;
  return [
    checkout,
    {
      action: setUpVpAction,
      with: { "node-version-file": "package.json", cache: true, version: pinned },
    },
  ];
}

function gateStepsFor(
  command: string,
  steps: readonly SetUpStep[],
  options?: GateJobOptions,
): string {
  const withEnv = options?.env ? ` with env ${JSON.stringify(options.env)}` : "";
  const withId = options?.gateOutput ? ` with id ${options.gateOutput}` : "";
  const runsBefore = (options?.runsBeforeTheGate ?? [])
    .map((before) =>
      typeof before === "string"
        ? `run ${before}, `
        : `run ${before.run} with env ${JSON.stringify(before.env)}, `,
    )
    .join("");
  const after = options?.stepsAfterTheGate ? `, and ${options.stepsAfterTheGate} more` : "";
  return `${steps.map(describedStep).join(", ")}, then ${runsBefore}run ${command}${withId}${withEnv}, each setting nothing else but a name${after}`;
}

function withMatches(given: Record<string, unknown>, expected: SetUpStep): boolean {
  const allowed = { ...expected.mayAlsoSet, ...expected.with };
  return (
    Object.keys(expected.with).every((key) => key in given) &&
    Object.entries(given).every(
      ([key, value]) => key in allowed && isDeepStrictEqual(value, allowed[key]),
    )
  );
}

function setUpStepProblem(step: Step, expected: SetUpStep): string | undefined {
  const beyond = keysBeyond(step, keysOfASetUpStep);
  if (beyond.length > 0) return `sets ${beyond.join(", ")}`;
  if (actionOf(step) !== expected.action) {
    return `uses ${step.uses ?? "no action"}, not ${expected.action}`;
  }
  const given = step.with ?? {};
  const compared =
    expected.action === setUpVpAction ? { ...given, version: expected.with.version } : given;
  if (withMatches(compared, expected)) return undefined;
  return `has with ${JSON.stringify(given)}, not ${JSON.stringify(expected.with)}`;
}

function gateStepProblem(
  step: Step,
  command: string,
  env?: Record<string, unknown>,
  id?: string,
): string | undefined {
  const allowed = [...keysOfTheGateStep, ...(env ? ["env"] : []), ...(id ? ["id"] : [])];
  const beyond = keysBeyond(step, allowed);
  if (beyond.length > 0) return `sets ${beyond.join(", ")}`;
  const run = typeof step.run === "string" ? step.run.trim() : undefined;
  if (run !== command) return `runs ${run ?? "nothing"}, not ${command}`;
  if (id !== undefined && step.id !== id) return `has id ${JSON.stringify(step.id)}, not ${id}`;
  if (env && !isDeepStrictEqual(step.env, env)) {
    return `has env ${JSON.stringify(step.env ?? {})}, not ${JSON.stringify(env)}`;
  }
  return undefined;
}

function decisionProblems(
  name: string,
  steps: readonly Step[],
  { id, command, env }: DecisionStep,
): { problems: string[]; rest: Step[] } {
  const decision = steps[decidedAt];
  const wantedIf = `\${{ steps.${id}.outputs.run == 'true' }}`;
  const exactly = `after the checkout and the Vite+ setup, step ${decidedAt + 1} has id ${id}, runs ${command} with env ${JSON.stringify(env)} and sets nothing else; every step after it has if ${JSON.stringify(wantedIf)} and sets that alone beside what a gate job's step sets.`;
  const rest = steps.filter((_, index) => index !== decidedAt);
  const problems = [
    ...(decision !== undefined &&
    keysBeyond(decision, keysOfADecisionStep).length === 0 &&
    decision.id === id &&
    decision.run?.trim() === command &&
    isDeepStrictEqual(decision.env, env)
      ? []
      : [`the ${name} job does not decide first: ${exactly}`]),
    ...rest
      .slice(decidedAt)
      .flatMap((step, index) =>
        step.if === wantedIf
          ? []
          : [
              `step ${decidedAt + index + 2} of the ${name} job has if ${JSON.stringify(step.if)}, not ${JSON.stringify(wantedIf)}: ${exactly}`,
            ],
      ),
  ];
  return {
    problems,
    rest: rest.map((step, index) =>
      index < decidedAt
        ? step
        : Object.fromEntries(Object.entries(step).filter(([key]) => key !== "if")),
    ),
  };
}

function stepProblems(
  name: string,
  allSteps: readonly Step[],
  command: string,
  pinned: string,
  options?: GateJobOptions,
): string[] {
  const decided = options?.skippedBy
    ? decisionProblems(name, allSteps, options.skippedBy)
    : { problems: [], rest: [...allSteps] };
  const steps = decided.rest;
  const expectedSteps = setUpStepsWith(pinned, options);
  const runsBefore = options?.runsBeforeTheGate ?? [];
  const exactly = `a gate job's steps are exactly ${gateStepsFor(command, expectedSteps, options)}.`;
  const gateAt = expectedSteps.length + runsBefore.length;
  const wanted = gateAt + 1 + (options?.stepsAfterTheGate ?? 0);
  if (steps.length !== wanted) {
    return [
      ...decided.problems,
      `the ${name} job has ${allSteps.length} steps, not ${wanted + (options?.skippedBy ? 1 : 0)}; ${exactly}`,
    ];
  }
  const problems = steps.slice(0, gateAt + 1).flatMap((step, index) => {
    const number = options?.skippedBy && index >= decidedAt ? index + 2 : index + 1;
    const expected = expectedSteps[index];
    const runBefore = runsBefore[index - expectedSteps.length];
    const problem =
      expected !== undefined
        ? setUpStepProblem(step, expected)
        : runBefore !== undefined
          ? typeof runBefore === "string"
            ? gateStepProblem(step, runBefore)
            : gateStepProblem(step, runBefore.run, runBefore.env)
          : gateStepProblem(step, command, options?.env, options?.gateOutput);
    return problem === undefined
      ? []
      : [`step ${number} of the ${name} job ${problem}; ${exactly}`];
  });
  return [...decided.problems, ...problems];
}

export function vitePlusVersionProblems(
  workflow: Workflow,
  pinned: string = catalogVitePlus(),
): string[] {
  return Object.entries(workflow.jobs ?? {}).flatMap(([name, { steps = [] }]) =>
    steps.flatMap((step, index) => {
      if (actionOf(step) !== setUpVpAction) return [];
      const version = step.with?.version;
      if (isDeepStrictEqual(version, pinned)) return [];
      const given = version === undefined ? "no version" : `version ${JSON.stringify(version)}`;
      return [
        `step ${index + 1} of the ${name} job sets up Vite+ with ${given}; give it version ${JSON.stringify(pinned)}, the vite-plus release the catalog pins.`,
      ];
    }),
  );
}

function strategyProblems(name: string, job: Job, options?: GateJobOptions): string[] {
  if (options?.matrixProblems === undefined) return [];
  const strategy = job.strategy;
  if (typeof strategy !== "object" || strategy === null || Array.isArray(strategy)) {
    return [`the ${name} job has no strategy with a matrix.`];
  }
  return [
    ...keysBeyond(strategy, keysOfAStrategy).map(
      (key) =>
        `the ${name} job's strategy sets ${key}; a gate job's strategy sets only ${keysOfAStrategy.join(", ")}.`,
    ),
    ...(Reflect.get(strategy, "fail-fast") === false
      ? []
      : [
          `the ${name} job's strategy does not set fail-fast: false, so one failure cancels the runs beside it.`,
        ]),
    ...options.matrixProblems(Reflect.get(strategy, "matrix")),
  ];
}

function wiringOf(options?: GateJobOptions): Record<string, unknown> {
  return {
    ...(options?.needs === undefined ? {} : { needs: options.needs }),
    ...(options?.gateOutput === undefined
      ? {}
      : {
          outputs: {
            [options.gateOutput]: `\${{ steps.${options.gateOutput}.outputs.${options.gateOutput} }}`,
          },
        }),
  };
}

function wiringProblems(name: string, job: Job, wiring: Record<string, unknown>): string[] {
  return Object.entries(wiring).flatMap(([key, value]) =>
    isDeepStrictEqual(job[key], value)
      ? []
      : [`the ${name} job has ${key} ${JSON.stringify(job[key])}, not ${JSON.stringify(value)}.`],
  );
}

export function gateJobProblems(
  workflow: Workflow,
  name: string,
  command: string,
  options?: GateJobOptions,
): string[] {
  validateGateOptions(options);
  const pinned = catalogVitePlus();
  const job = workflow.jobs?.[name];
  if (job === undefined) return [`the workflow has no ${name} job.`];
  const wiring = wiringOf(options);
  const gateSecrets = secretsNamedIn(options?.env ?? {}).map(({ read }) => read);
  return [
    ...keysBeyond(workflow, keysOfAGateWorkflow).map(
      (key) =>
        `the workflow of the ${name} job sets ${key}; a gate job's workflow sets only ${keysOfAGateWorkflow.join(", ")}.`,
    ),
    ...(workflow.concurrency === undefined
      ? []
      : supersededRunProblems(
          workflow,
          typeof workflow.name === "string" ? workflow.name : "unnamed",
        ).map((problem) => `the workflow of the ${name} job sets concurrency, and ${problem}`)),
    ...(options?.onlyIf === undefined || job.if === options.onlyIf
      ? []
      : [
          `the ${name} job has if ${JSON.stringify(job.if)}, not ${JSON.stringify(options.onlyIf)}.`,
        ]),
    ...wiringProblems(name, job, wiring),
    ...keysBeyond(job, [
      ...keysOfAGateJob,
      ...Object.keys(wiring),
      ...(options?.matrixProblems ? ["strategy"] : []),
      ...(options?.onlyIf === undefined ? [] : ["if"]),
    ]).map(
      (key) => `the ${name} job sets ${key}; a gate job sets only ${keysOfAGateJob.join(", ")}.`,
    ),
    ...strategyProblems(name, job, options),
    ...(typeof job["timeout-minutes"] === "number"
      ? []
      : [`give the ${name} job timeout-minutes, so a hung step ends.`]),
    ...stepProblems(name, job.steps ?? [], command, pinned, options),
    ...vitePlusVersionProblems({ jobs: { [name]: job } }, pinned),
    ...writeScopes(job.permissions ?? workflow.permissions).map(
      (scope) => `the ${name} job is given ${scope}; a gate job only reads.`,
    ),
    ...secretsNamedIn(job)
      .filter(({ read }) => !gateSecrets.includes(read))
      .map(({ read }) => `the ${name} job reads ${read}; a gate job reads no secret.`),
  ];
}
