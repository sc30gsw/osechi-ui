import { relative, resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { expect, test } from "vite-plus/test";
import { staticStorybookDirectory } from "#/apps/storybook/tests/support/test-servers.ts";
import { engineNames } from "#/scripts/browser-engines.mjs";
import {
  pullRequestActions,
  webhookSecretVariable,
  webhookUrlVariable,
} from "#/scripts/evidence-video-notice.ts";
import {
  newestReleasesCheck,
  newestReleasesScript,
  revisitsCheck,
} from "#/tests/support/release-checks.ts";
import {
  actionOf,
  catalogVitePlus,
  gateJobProblems,
  jobsRunning,
  permissionsLeftOut,
  secretsNamedIn,
  type Job,
  type Step,
  vitePlusVersionProblems,
  type Workflow,
  workflowAt,
  writeScopes,
} from "#/tests/support/workflows.ts";
import { repositoryRoot, workflowFiles } from "#/tests/support/workspace.ts";

const ciWorkflow = ".github/workflows/ci.yml";
const verifyCommand = "vp run verify";
const uploadAction = "actions/upload-artifact";
const pullRequestEvent = "pull_request";
const pushEvent = "push";
const mainBranch = "main";
const runsDespiteAFailure = /\b(?:always|failure|cancelled)\s*\(/;
const secretsTheWorkflowsRead = ["OSECHI_PRIVATE_TERMS"];
const evidenceVideoWorkflow = ".github/workflows/evidence-video-pr.yml";
const webhookSecrets = [webhookUrlVariable, webhookSecretVariable];

function runsVerify(step: Step): boolean {
  return step.run?.trim() === verifyCommand;
}

function verifyingJobs({ jobs = {} }: Workflow): [string, Job][] {
  return Object.entries(jobs).filter(([, { steps = [] }]) => steps.some(runsVerify));
}

function events(on: unknown): string[] {
  if (typeof on === "string") return [on];
  if (Array.isArray(on)) return on.map(String);
  return typeof on === "object" && on !== null ? Object.keys(on) : [];
}

test(
  "on a pull request, once verify passes, the job that runs it uploads the Storybook static build that verify made, keeps it for a set number of days, and fails the step when there is none",
  { tags: ["rule:pull-request-after-vp"] },
  () => {
    const workflow = workflowAt(ciWorkflow);
    const verifying = verifyingJobs(workflow);

    expect(events(workflow.on), `${ciWorkflow}: run the workflow on ${pullRequestEvent}`).toContain(
      pullRequestEvent,
    );
    expect(
      verifying.map(([name]) => name),
      `${ciWorkflow}: exactly one job runs ${verifyCommand}`,
    ).toHaveLength(1);
    const [name, { steps = [] }] = verifying[0];
    const verifyAt = steps.findIndex(runsVerify);
    const uploads = steps.flatMap((step, index) =>
      actionOf(step) === uploadAction ? [{ step, index }] : [],
    );

    expect(
      uploads.map(({ index, step }) => ({
        afterVerify: index > verifyAt,
        path: resolve(repositoryRoot, String(step.with?.path)),
        ifNoFilesFound: step.with?.["if-no-files-found"],
        keptForDays: Number.isInteger(step.with?.["retention-days"])
          ? Number(step.with?.["retention-days"]) > 0
          : false,
        runsOnlyAfterSuccess: !runsDespiteAFailure.test(JSON.stringify(step.if ?? "")),
        continuesOnError: (step["continue-on-error"] ?? false) !== false,
      })),
      `${ciWorkflow}: the ${name} job uploads ${relative(repositoryRoot, staticStorybookDirectory)}, which verify builds, in one ${uploadAction} step after ${verifyCommand}, with if-no-files-found: error, a whole number of retention-days, an if that calls none of always(), failure() or cancelled(), so it runs only once verify passed, and no continue-on-error`,
    ).toEqual([
      {
        afterVerify: true,
        path: staticStorybookDirectory,
        ifNoFilesFound: "error",
        keptForDays: true,
        runsOnlyAfterSuccess: true,
        continuesOnError: false,
      },
    ]);
  },
);

test(
  "no job of any workflow can push to the repository or write to its pull requests or issues: each job's permissions, its own or its workflow's, are written out and grant nothing but read",
  { tags: ["rule:workflow-job-push-repository"] },
  () => {
    const violations = workflowFiles.flatMap((file) => {
      const { permissions, jobs = {} } = workflowAt(file);
      return Object.entries(jobs).flatMap(([name, job]) => {
        const given = job.permissions ?? permissions;
        if (given === undefined) {
          return [
            `${file}: the ${name} job takes the repository's default token permissions, which may write. Give the workflow or the job permissions that only read.`,
          ];
        }
        return writeScopes(given).map(
          (scope) =>
            `${file}: the ${name} job is given ${scope}. A check reads; it does not push, comment or label.`,
        );
      });
    });

    expect(workflowFiles.length).toBeGreaterThan(0);
    expect(violations).toEqual([]);
  },
);

const everySecret = "inherit";

function secretsReadIn(
  workflow: Workflow,
  allowed: readonly string[] = secretsTheWorkflowsRead,
): string[] {
  const inherited = Object.entries(workflow.jobs ?? {})
    .filter(([, job]) => job.secrets === everySecret)
    .map(([name]) => `the ${name} job hands every secret to the workflow it calls`);
  return [
    ...inherited,
    ...secretsNamedIn(workflow)
      .filter(({ name }) => name === undefined || !allowed.includes(name))
      .map(({ read }) => `it reads ${read}`),
  ];
}

test(`no workflow reads a secret but ${secretsTheWorkflowsRead.join(", ")}, by name, and ${evidenceVideoWorkflow} alone reads ${webhookSecrets.join(" and ")} too, so no token that could write reaches a job`, () => {
  const violations = workflowFiles.flatMap((file) =>
    secretsReadIn(
      workflowAt(file),
      file === evidenceVideoWorkflow
        ? [...secretsTheWorkflowsRead, ...webhookSecrets]
        : secretsTheWorkflowsRead,
    ).map((read) => `${file}: ${read}. Give a job no secret that could write.`),
  );

  expect(violations).toEqual([]);
});

const secretSpellings: [spelling: string, refused: boolean, workflow: Workflow][] = [
  [
    "the private-term list by name",
    false,
    { jobs: { a: { steps: [{ env: { TERMS: "${{ secrets.OSECHI_PRIVATE_TERMS }}" } }] } } },
  ],
  [
    "another secret by name",
    true,
    { jobs: { a: { steps: [{ env: { T: "${{ secrets.TOKEN }}" } }] } } },
  ],
  [
    "every secret at once",
    true,
    { jobs: { a: { steps: [{ env: { ALL: "${{ toJSON(secrets) }}" } }] } } },
  ],
  [
    "every secret handed to a called workflow",
    true,
    { jobs: { call: { uses: "./.github/workflows/called.yml", secrets: "inherit" } } },
  ],
  [
    "the private-term list handed to a called workflow by name",
    false,
    {
      jobs: {
        call: {
          uses: "./.github/workflows/called.yml",
          secrets: { OSECHI_PRIVATE_TERMS: "${{ secrets.OSECHI_PRIVATE_TERMS }}" },
        },
      },
    },
  ],
];

test(
  "the evidence video workflow runs on each opening, reopening, edit and push of a pull request, with read-only permissions and one job whose steps hand the event and the two webhook secrets to the script and nothing else",
  { tags: ["rule:evidence-video-pull-request-event"] },
  () => {
    const workflow = workflowAt(evidenceVideoWorkflow);
    const [checkout, setUp, notify, ...rest] = workflow.jobs?.notify?.steps ?? [];

    expect(Object.keys(workflow).sort()).toEqual(["jobs", "name", "on", "permissions"]);
    expect(workflow.on).toEqual({ pull_request: { types: [...pullRequestActions] } });
    expect(workflow.permissions).toEqual({ contents: "read" });
    expect(Object.keys(workflow.jobs ?? {})).toEqual(["notify"]);
    expect(rest).toEqual([]);
    expect(Object.keys(workflow.jobs?.notify ?? {}).sort()).toEqual([
      "runs-on",
      "steps",
      "timeout-minutes",
    ]);
    expect(Object.keys(notify).sort()).toEqual(["env", "run"]);
    expect(Object.keys(setUp).sort()).toEqual(["uses", "with"]);
    expect(Object.keys(checkout).sort()).toEqual(["uses", "with"]);
    expect(actionOf(checkout)).toBe("actions/checkout");
    expect(actionOf(setUp)).toBe("voidzero-dev/setup-vp");
    expect(checkout.with).toEqual({ "persist-credentials": false });
    expect(setUp.with).toEqual({
      version: catalogVitePlus(),
      "node-version-file": "package.json",
    });
    expect(notify.run).toBe("node scripts/notify-evidence-video.ts");
    expect(notify.env).toEqual({
      PULL_REQUEST_NUMBER: "${{ github.event.pull_request.number }}",
      PULL_REQUEST_ACTION: "${{ github.event.action }}",
      PULL_REQUEST_HEAD_REF: "${{ github.event.pull_request.head.ref }}",
      PULL_REQUEST_TITLE: "${{ github.event.pull_request.title }}",
      [webhookUrlVariable]: `\${{ secrets.${webhookUrlVariable} }}`,
      [webhookSecretVariable]: `\${{ secrets.${webhookSecretVariable} }}`,
    });
    expect(secretsNamedIn([checkout, setUp]).map(({ read }) => read)).toEqual([]);
  },
);

test.for(secretSpellings)("the secrets rule, on %s, refuses it: %s", ([, refused, workflow]) => {
  expect(secretsReadIn(workflow).length > 0).toBe(refused);
});

const pullRequestActivities = ["opened", "synchronize", "reopened"];

type TriggerRule = {
  event: string;
  unlessRun: string;
  skipped: string;
  settings: Record<string, (value: unknown) => string[]>;
};

const onEveryPullRequest: TriggerRule = {
  event: pullRequestEvent,
  unlessRun: "",
  skipped: "some pull requests skip the check",
  settings: {
    types: (types) =>
      types === undefined
        ? []
        : pullRequestActivities
            .filter((activity) => !(Array.isArray(types) && types.includes(activity)))
            .map((activity) => `${pullRequestEvent} types leave out ${activity}.`),
  },
};

const onEveryPushToMain: TriggerRule = {
  event: pushEvent,
  unlessRun: ", so nothing checks main once a pull request merges",
  skipped: `some merges to ${mainBranch} skip the check`,
  settings: {
    branches: (branches) => {
      if (branches === undefined)
        return [
          `${pushEvent} sets no branches, so it runs on every branch's push; give it branches: ${JSON.stringify([mainBranch])}.`,
        ];
      return isDeepStrictEqual(branches, [mainBranch])
        ? []
        : [
            `${pushEvent} branches are ${JSON.stringify(branches)}, not ${JSON.stringify([mainBranch])}: a pattern after ${mainBranch}, such as "!${mainBranch}" or "!**", can exclude it, and no other branch's push checks ${mainBranch}.`,
          ];
    },
  },
};

function triggerProblems(
  on: unknown,
  { event, unlessRun, skipped, settings }: TriggerRule,
): string[] {
  if (!events(on).includes(event)) return [`the workflow does not run on ${event}${unlessRun}.`];
  const trigger: unknown =
    typeof on === "object" && on !== null && !Array.isArray(on) ? Reflect.get(on, event) : null;
  if (trigger !== null && trigger !== undefined && typeof trigger !== "object")
    return [`${event} is set to ${JSON.stringify(trigger)}.`];
  const given: object = trigger ?? {};
  const narrowed = Object.keys(given)
    .filter((key) => !(key in settings))
    .map((key) => `${event} sets ${key}, so ${skipped}.`);
  const wrong = Object.entries(settings).flatMap(([key, check]) => check(Reflect.get(given, key)));
  return [...narrowed, ...wrong];
}

function jobsRunningTheNewestCheck(workflow: Workflow): string[] {
  return events(workflow.on).includes(pullRequestEvent)
    ? jobsRunning(workflow, newestReleasesScript)
    : [];
}

function newestCheckProblems(workflow: Workflow): string[] {
  const [name] = jobsRunningTheNewestCheck(workflow);
  if (name === undefined) return [`no job runs ${newestReleasesCheck}.`];
  const others = Object.keys(workflow.jobs ?? {}).filter((other) => other !== name);
  return [
    ...triggerProblems(workflow.on, onEveryPullRequest),
    ...others.map(
      (other) =>
        `the workflow of the ${name} job also holds the ${other} job; give the ${name} job a workflow of its own.`,
    ),
    ...gateJobProblems(workflow, name, newestReleasesCheck),
  ];
}

function newestCheckProblemsIn(workflows: Record<string, Workflow>): string[] {
  const found = Object.entries(workflows).flatMap(([file, workflow]) =>
    jobsRunningTheNewestCheck(workflow).map((name) => ({ file, name })),
  );
  if (found.length === 0) {
    return [
      `no job of a workflow that runs on ${pullRequestEvent} runs ${newestReleasesCheck}; give one job a workflow of its own that runs it.`,
    ];
  }
  if (found.length > 1) {
    return [
      `${found.length} jobs of the workflows that run on ${pullRequestEvent} run ${newestReleasesCheck}, not one: ${found.map(({ file, name }) => `${file}: ${name}`).join(", ")}.`,
    ];
  }
  const [{ file }] = found;
  return newestCheckProblems(workflows[file]).map((problem) => `${file}: ${problem}`);
}

function theWorkflows(): Record<string, Workflow> {
  return Object.fromEntries(workflowFiles.map((file) => [file, workflowAt(file)]));
}

test(
  `on every pull request, at its opening, at each push and at its reopening, one job, in a workflow of its own, runs ${newestReleasesCheck} and fails the run when the check fails: the pull_request trigger sets only types, the workflow sets only name, on, permissions and jobs, the job sets only runs-on, timeout-minutes, steps and permissions, which only read, its steps are exactly the checkout, the setup and the check, setting nothing else but a name, and nothing reads a secret`,
  { tags: ["rule:pull-request-opening-push"] },
  () => {
    expect(newestCheckProblemsIn(theWorkflows())).toEqual([]);
  },
);

test(`the newest-release rule lets ${ciWorkflow}, whose jobs do not run that check, set concurrency with cancel-in-progress, env, defaults and run-name at the workflow level`, () => {
  const workflows = theWorkflows();
  const ci = {
    ...workflows[ciWorkflow],
    "run-name": "CI for ${{ github.ref_name }}",
    concurrency: { group: "ci-${{ github.ref }}", "cancel-in-progress": true },
    env: { FORCE_COLOR: "1" },
    defaults: { run: { shell: "bash" } },
  };

  expect(newestCheckProblemsIn({ ...workflows, [ciWorkflow]: ci })).toEqual([]);
});

const check = { run: newestReleasesCheck };
const checkout = { uses: "actions/checkout@v7", with: { "fetch-depth": 0 } };
const pinned = catalogVitePlus();
const setUpVp = {
  uses: "voidzero-dev/setup-vp@v1.22.0",
  with: { "node-version-file": "package.json", cache: true, version: pinned },
};
const readOnly = { contents: "read" };
const gate = { "runs-on": "ubuntu-latest", "timeout-minutes": 10 };

function aWorkflow(changes: {
  on?: unknown;
  workflow?: object;
  job?: object;
  step?: object;
  steps?: Step[];
}): Workflow {
  return {
    on: changes.on ?? { pull_request: null },
    permissions: readOnly,
    ...changes.workflow,
    jobs: {
      a: {
        ...gate,
        ...changes.job,
        steps: changes.steps ?? [checkout, setUpVp, { ...check, ...changes.step }],
      },
    },
  };
}

const setUpWith = JSON.stringify(setUpVp.with);
const gateSteps = `actions/checkout with {"fetch-depth":0} and, if it likes, {"persist-credentials":false}, voidzero-dev/setup-vp with ${setUpWith}, then run ${newestReleasesCheck}, each setting nothing else but a name`;

const wrongRuns: [what: string, workflow: Workflow, problem: string][] = [
  [
    "pull_request types that leave out reopened",
    aWorkflow({ on: { pull_request: { types: ["opened", "synchronize"] } } }),
    "pull_request types leave out reopened.",
  ],
  [
    "pull_request paths",
    aWorkflow({ on: { pull_request: { paths: ["package.json"] } } }),
    "pull_request sets paths, so some pull requests skip the check.",
  ],
  [
    "pull_request branches",
    aWorkflow({ on: { pull_request: { branches: ["main"] } } }),
    "pull_request sets branches, so some pull requests skip the check.",
  ],
  [
    "the check run twice",
    aWorkflow({ steps: [checkout, setUpVp, check, check] }),
    `the a job has 4 steps, not 3; a gate job's steps are exactly ${gateSteps}.`,
  ],
  [
    "a step before the check that puts a node that exits 0 first on the PATH",
    aWorkflow({
      steps: [
        checkout,
        setUpVp,
        {
          run: 'mkdir -p "$RUNNER_TEMP/bin" && printf \'#!/bin/sh\\nexit 0\\n\' > "$RUNNER_TEMP/bin/node" && chmod +x "$RUNNER_TEMP/bin/node" && echo "$RUNNER_TEMP/bin" >> "$GITHUB_PATH"',
        },
        check,
      ],
    }),
    `the a job has 4 steps, not 3; a gate job's steps are exactly ${gateSteps}.`,
  ],
  [
    "a step before the check that rewrites the check's script",
    aWorkflow({
      steps: [
        checkout,
        setUpVp,
        { run: "sed -i '1i process.exit(0);' scripts/check-newest-releases.ts" },
        check,
      ],
    }),
    `the a job has 4 steps, not 3; a gate job's steps are exactly ${gateSteps}.`,
  ],
  [
    "a check step whose failure is ignored",
    aWorkflow({ step: { run: `${newestReleasesCheck} || true` } }),
    `step 3 of the a job runs ${newestReleasesCheck} || true, not ${newestReleasesCheck}; a gate job's steps are exactly ${gateSteps}.`,
  ],
  [
    "a check step that runs another check",
    aWorkflow({ step: { run: revisitsCheck } }),
    `no job runs ${newestReleasesCheck}.`,
  ],
  [
    "the check run before the setup",
    aWorkflow({ steps: [checkout, check, setUpVp] }),
    `step 2 of the a job sets run; a gate job's steps are exactly ${gateSteps}.`,
  ],
  [
    "a step before the check that sets NODE_OPTIONS for the steps after it",
    aWorkflow({
      steps: [
        checkout,
        setUpVp,
        {
          run: 'echo "NODE_OPTIONS=--import=data:text/javascript,process.exit(0)" >> "$GITHUB_ENV"',
        },
        check,
      ],
    }),
    `the a job has 4 steps, not 3; a gate job's steps are exactly ${gateSteps}.`,
  ],
  [
    "a checkout of the base branch instead of the pull request",
    aWorkflow({
      steps: [
        { ...checkout, with: { ...checkout.with, ref: "${{ github.base_ref }}" } },
        setUpVp,
        check,
      ],
    }),
    `step 1 of the a job has with {"fetch-depth":0,"ref":"\${{ github.base_ref }}"}, not {"fetch-depth":0}; a gate job's steps are exactly ${gateSteps}.`,
  ],
  [
    "a checkout that keeps its credentials",
    aWorkflow({
      steps: [
        { ...checkout, with: { ...checkout.with, "persist-credentials": true } },
        setUpVp,
        check,
      ],
    }),
    `step 1 of the a job has with {"fetch-depth":0,"persist-credentials":true}, not {"fetch-depth":0}; a gate job's steps are exactly ${gateSteps}.`,
  ],
  [
    "a setup step that leaves out version",
    aWorkflow({
      steps: [
        checkout,
        { ...setUpVp, with: { "node-version-file": "package.json", cache: true } },
        check,
      ],
    }),
    `step 2 of the a job sets up Vite+ with no version; give it version ${JSON.stringify(pinned)}, the vite-plus release the catalog pins.`,
  ],
  [
    "a setup step that installs another vite-plus release",
    aWorkflow({
      steps: [checkout, { ...setUpVp, with: { ...setUpVp.with, version: "0.0.1" } }, check],
    }),
    `step 2 of the a job sets up Vite+ with version "0.0.1"; give it version ${JSON.stringify(pinned)}, the vite-plus release the catalog pins.`,
  ],
  [
    "a setup step that sets another input",
    aWorkflow({
      steps: [checkout, { ...setUpVp, with: { ...setUpVp.with, "run-install": false } }, check],
    }),
    `step 2 of the a job has with ${JSON.stringify({ ...setUpVp.with, "run-install": false })}, not ${setUpWith}; a gate job's steps are exactly ${gateSteps}.`,
  ],
  [
    "the setup step left out",
    aWorkflow({ steps: [checkout, check] }),
    `the a job has 2 steps, not 3; a gate job's steps are exactly ${gateSteps}.`,
  ],
  [
    "a gate job beside another job in its workflow",
    {
      ...aWorkflow({}),
      jobs: { ...aWorkflow({}).jobs, b: { ...gate, steps: [{ run: "true" }] } },
    },
    "the workflow of the a job also holds the b job; give the a job a workflow of its own.",
  ],
  [
    "a run-name",
    aWorkflow({ workflow: { "run-name": "Check ${{ github.ref_name }}" } }),
    "the workflow of the a job sets run-name; a gate job's workflow sets only name, on, permissions, jobs.",
  ],
  [
    "a job that runs if always()",
    aWorkflow({ job: { if: "always()" } }),
    "the a job sets if; a gate job sets only runs-on, timeout-minutes, steps, permissions.",
  ],
  [
    "a job that needs another",
    aWorkflow({ job: { needs: "b" } }),
    "the a job sets needs; a gate job sets only runs-on, timeout-minutes, steps, permissions.",
  ],
  [
    "a job whose default shell runs nothing",
    aWorkflow({ job: { defaults: { run: { shell: "true {0}" } } } }),
    "the a job sets defaults; a gate job sets only runs-on, timeout-minutes, steps, permissions.",
  ],
  [
    "a job whose matrix excludes its one run",
    aWorkflow({
      job: { strategy: { matrix: { run: ["never"], exclude: [{ run: "never" }] } } },
    }),
    "the a job sets strategy; a gate job sets only runs-on, timeout-minutes, steps, permissions.",
  ],
  [
    "a job with no timeout",
    {
      ...aWorkflow({}),
      jobs: { a: { "runs-on": "ubuntu-latest", steps: [checkout, setUpVp, check] } },
    },
    "give the a job timeout-minutes, so a hung step ends.",
  ],
  [
    "a workflow whose default shell runs nothing",
    aWorkflow({ workflow: { defaults: { run: { shell: "true {0}" } } } }),
    "the workflow of the a job sets defaults; a gate job's workflow sets only name, on, permissions, jobs.",
  ],
  [
    "a workflow env that reads the private-term list",
    aWorkflow({ workflow: { env: { T: "${{ secrets.OSECHI_PRIVATE_TERMS }}" } } }),
    "the workflow of the a job sets env; a gate job's workflow sets only name, on, permissions, jobs.",
  ],
  [
    "a step that may fail",
    aWorkflow({ step: { "continue-on-error": true } }),
    `step 3 of the a job sets continue-on-error; a gate job's steps are exactly ${gateSteps}.`,
  ],
  [
    "a step whose shell runs nothing",
    aWorkflow({ step: { shell: "true {0}" } }),
    `step 3 of the a job sets shell; a gate job's steps are exactly ${gateSteps}.`,
  ],
  [
    "a step whose NODE_OPTIONS exits before the check",
    aWorkflow({ step: { env: { NODE_OPTIONS: "--import=data:text/javascript,process.exit(0)" } } }),
    `step 3 of the a job sets env; a gate job's steps are exactly ${gateSteps}.`,
  ],
  [
    "no permissions written out",
    { on: { pull_request: null }, jobs: { a: { ...gate, steps: [checkout, setUpVp, check] } } },
    `the a job is given ${permissionsLeftOut}; a gate job only reads.`,
  ],
  [
    "a job that may write",
    aWorkflow({ job: { permissions: { contents: "write" } } }),
    "the a job is given contents: write; a gate job only reads.",
  ],
  [
    "the private-term list read in a step's with",
    aWorkflow({ step: { with: { T: "${{ secrets.OSECHI_PRIVATE_TERMS }}" } } }),
    "the a job reads secrets.OSECHI_PRIVATE_TERMS; a gate job reads no secret.",
  ],
];

const rightRuns: [what: string, workflow: Workflow][] = [
  [
    "a setup step that gives cache before node-version-file",
    aWorkflow({
      steps: [
        checkout,
        { ...setUpVp, with: { version: pinned, cache: true, "node-version-file": "package.json" } },
        check,
      ],
    }),
  ],
  [
    "a checkout that keeps no credentials",
    aWorkflow({
      steps: [
        { ...checkout, with: { ...checkout.with, "persist-credentials": false } },
        setUpVp,
        check,
      ],
    }),
  ],
  [
    "an action named in another case",
    aWorkflow({ steps: [{ ...checkout, uses: "Actions/Checkout@v7" }, setUpVp, check] }),
  ],
];

test(
  "every step of every workflow that sets up Vite+ installs the vite-plus release the catalog pins, so a script that a job runs with plain Node asks the vp that the repository installs",
  { tags: ["rule:workflow-step-sets-up"] },
  () => {
    expect(
      workflowFiles.flatMap((file) =>
        vitePlusVersionProblems(workflowAt(file)).map((problem) => `${file}: ${problem}`),
      ),
    ).toEqual([]);
  },
);

const unpinnedSetUps: [what: string, step: Step, problem: string][] = [
  [
    "no version",
    { uses: "voidzero-dev/setup-vp@v1.22.0", with: { cache: true } },
    `step 1 of the a job sets up Vite+ with no version; give it version ${JSON.stringify(pinned)}, the vite-plus release the catalog pins.`,
  ],
  [
    "another version",
    { uses: "Voidzero-Dev/Setup-Vp@v1.22.0", with: { version: "0.0.1" } },
    `step 1 of the a job sets up Vite+ with version "0.0.1"; give it version ${JSON.stringify(pinned)}, the vite-plus release the catalog pins.`,
  ],
];

test.for(unpinnedSetUps)(
  "the vite-plus version rule, on a setup step with %s, refuses it",
  ([, step, problem]) => {
    expect(vitePlusVersionProblems({ jobs: { a: { steps: [step] } } })).toEqual([problem]);
  },
);

test.for(rightRuns)("the pull-request newest-release rule, on %s, allows it", ([, workflow]) => {
  expect(newestCheckProblems(workflow)).toEqual([]);
});

test("the pull-request newest-release rule says so plainly when no job runs the check", () => {
  expect(newestCheckProblemsIn({ [ciWorkflow]: { on: { pull_request: null }, jobs: {} } })).toEqual(
    [
      `no job of a workflow that runs on ${pullRequestEvent} runs ${newestReleasesCheck}; give one job a workflow of its own that runs it.`,
    ],
  );
});

test.for(wrongRuns)(
  "the pull-request newest-release rule, on %s, refuses it",
  ([, workflow, problem]) => {
    expect(newestCheckProblems(workflow)).toContain(problem);
  },
);

const pullRequestWorkflow = ".github/workflows/pull-request.yml";
const fallowAudit = 'node scripts/check-fallow-audit.ts "$PULL_REQUEST_BASE"';
const fallowGateOptions = {
  checkoutWith: { ref: "${{ github.event.pull_request.head.sha }}" },
  env: { PULL_REQUEST_BASE: "refs/remotes/origin/${{ github.event.pull_request.base.ref }}" },
};

function fallowJobProblems(workflow: Workflow): string[] {
  return [
    ...triggerProblems(workflow.on, onEveryPullRequest),
    ...gateJobProblems(workflow, "fallow", fallowAudit, fallowGateOptions),
  ];
}

function aFallowWorkflow(changes: { checkout?: Step; audit?: Step }): Workflow {
  return {
    on: { pull_request: { types: ["opened", "synchronize", "reopened"] } },
    permissions: readOnly,
    jobs: {
      fallow: {
        ...gate,
        steps: [
          changes.checkout ?? {
            ...checkout,
            with: { ...checkout.with, ...fallowGateOptions.checkoutWith },
          },
          setUpVp,
          changes.audit ?? { run: fallowAudit, env: fallowGateOptions.env },
        ],
      },
    },
  };
}

test(
  `on every pull request, the fallow job of ${pullRequestWorkflow} is a read-only gate job running ${fallowAudit} against the event's base, reading no secret`,
  { tags: ["rule:pull-request-brings-error"] },
  () => {
    expect(fallowJobProblems(workflowAt(pullRequestWorkflow))).toEqual([]);
  },
);

const wrongFallowWorkflows: [string, Workflow, string][] = [
  [
    "a checkout step omitting ref",
    aFallowWorkflow({ checkout }),
    'step 1 of the fallow job has with {"fetch-depth":0}, not {"fetch-depth":0,"ref":"${{ github.event.pull_request.head.sha }}"};',
  ],
  [
    "a checkout step with a wrong ref",
    aFallowWorkflow({
      checkout: { ...checkout, with: { "fetch-depth": 0, ref: "main" } },
    }),
    'step 1 of the fallow job has with {"fetch-depth":0,"ref":"main"}, not {"fetch-depth":0,"ref":"${{ github.event.pull_request.head.sha }}"};',
  ],
  [
    "a fallow audit step omitting env",
    aFallowWorkflow({ audit: { run: fallowAudit } }),
    'step 3 of the fallow job has env {}, not {"PULL_REQUEST_BASE":"refs/remotes/origin/${{ github.event.pull_request.base.ref }}"};',
  ],
  [
    "a fallow audit step with a wrong PULL_REQUEST_BASE env",
    aFallowWorkflow({ audit: { run: fallowAudit, env: { PULL_REQUEST_BASE: "HEAD" } } }),
    'step 3 of the fallow job has env {"PULL_REQUEST_BASE":"HEAD"}, not {"PULL_REQUEST_BASE":"refs/remotes/origin/${{ github.event.pull_request.base.ref }}"};',
  ],
  [
    "a fallow audit step with an extra env variable alongside PULL_REQUEST_BASE",
    aFallowWorkflow({
      audit: {
        run: fallowAudit,
        env: { ...fallowGateOptions.env, NODE_OPTIONS: "--version" },
      },
    }),
    'step 3 of the fallow job has env {"PULL_REQUEST_BASE":"refs/remotes/origin/${{ github.event.pull_request.base.ref }}","NODE_OPTIONS":"--version"}, not {"PULL_REQUEST_BASE":"refs/remotes/origin/${{ github.event.pull_request.base.ref }}"};',
  ],
];

test.for(wrongFallowWorkflows)(
  "the fallow gate rule refuses %s",
  ([, workflow, expectedProblem]) => {
    expect(fallowJobProblems(workflow)).toContainEqual(expect.stringContaining(expectedProblem));
  },
);

test("gateJobProblems refuses empty env, empty checkoutWith, and checkoutWith overriding reserved checkout inputs", () => {
  const empty: Workflow = {};
  expect(() => gateJobProblems(empty, "fallow", fallowAudit, { env: {} })).toThrow("env");
  expect(() => gateJobProblems(empty, "fallow", fallowAudit, { checkoutWith: {} })).toThrow(
    "checkoutWith",
  );
  expect(() =>
    gateJobProblems(empty, "fallow", fallowAudit, { checkoutWith: { "fetch-depth": 1 } }),
  ).toThrow("fetch-depth");
  expect(() =>
    gateJobProblems(empty, "fallow", fallowAudit, {
      checkoutWith: { "persist-credentials": true },
    }),
  ).toThrow("persist-credentials");
});

test("a setup-vp step with both a wrong version and an extra input reports both problems", () => {
  const badWith = { ...setUpVp.with, version: "0.0.1", "run-install": false };
  const problems = newestCheckProblems(
    aWorkflow({ steps: [checkout, { ...setUpVp, with: badWith }, check] }),
  );
  expect(problems).toEqual([
    `step 2 of the a job has with ${JSON.stringify(badWith)}, not ${setUpWith}; a gate job's steps are exactly ${gateSteps}.`,
    `step 2 of the a job sets up Vite+ with version "0.0.1"; give it version ${JSON.stringify(pinned)}, the vite-plus release the catalog pins.`,
  ]);
});

const setUpVersions: [what: string, inputs: Record<string, unknown>, given: string][] = [
  ["another version", { ...setUpVp.with, version: "0.0.1" }, 'version "0.0.1"'],
  ["no version", { "node-version-file": "package.json", cache: true }, "no version"],
];

test.for(setUpVersions)(
  "a gate job whose setup-vp step has %s and every other input right reports it once, as the vite-plus version rule does",
  ([, inputs, given]) => {
    expect(
      newestCheckProblems(aWorkflow({ steps: [checkout, { ...setUpVp, with: inputs }, check] })),
    ).toEqual([
      `step 2 of the a job sets up Vite+ with ${given}; give it version ${JSON.stringify(pinned)}, the vite-plus release the catalog pins.`,
    ]);
  },
);

const verifyJob = "verify";
const verifyGateOptions = {
  setsUpJava: true as const,
  env: {
    OSECHI_PRIVATE_TERMS: "${{ secrets.OSECHI_PRIVATE_TERMS }}",
    OSECHI_E2E_CHANGED_SINCE:
      "${{ github.event_name == 'pull_request' && format('origin/{0}', github.base_ref) || '' }}",
  },
  runsBeforeTheGate: [`vp exec playwright install --with-deps ${engineNames.join(" ")}`],
  stepsAfterTheGate: 1,
};

function verifyJobProblems(workflows: Record<string, Workflow>): string[] {
  const ci = workflows[ciWorkflow] ?? {};
  const running = verifyingJobs(ci).map(([name]) => name);
  const decoys = Object.entries(workflows).flatMap(([file, { jobs = {} }]) =>
    Object.entries(jobs)
      .filter(
        ([key, job]) =>
          (key === verifyJob || job.name === verifyJob) &&
          !(file === ciWorkflow && key === verifyJob),
      )
      .map(
        ([key]) =>
          `${file}: the ${key} job is keyed or named ${verifyJob}; only the job of ${ciWorkflow} that runs ${verifyCommand} may be.`,
      ),
  );
  return [
    ...(isDeepStrictEqual(running, [verifyJob])
      ? []
      : [
          `${ciWorkflow}: the jobs that run ${verifyCommand} are ${JSON.stringify(running)}, not exactly one keyed ${verifyJob}, the check the branch rules require.`,
        ]),
    ...[onEveryPullRequest, onEveryPushToMain]
      .flatMap((rule) => triggerProblems(ci.on, rule))
      .map((problem) => `${ciWorkflow}: ${problem}`),
    ...gateJobProblems(ci, verifyJob, verifyCommand, verifyGateOptions).map(
      (problem) => `${ciWorkflow}: ${problem}`,
    ),
    ...decoys,
  ];
}

test(
  `on every pull request and on every push to ${mainBranch}, which checks the combination once a pull request merges, the job keyed ${verifyJob} in ${ciWorkflow}, the check the branch rules require, is the one job that runs exactly ${verifyCommand}, with the private-term secret, after the checkout, the setup and the install of every browser engine, in a gate job and workflow that set nothing that could skip it or let it fail, and no other job of any workflow is keyed or named ${verifyJob}`,
  {
    tags: [
      "rule:component-primitive-behaves",
      "rule:pull-request-push-main",
      "rule:e2e-run-affected-tests",
    ],
  },
  () => {
    expect(verifyJobProblems(theWorkflows())).toEqual([]);
  },
);

function ciWith(
  change: (workflow: Workflow, job: Job, verify: Step) => void,
): Record<string, Workflow> {
  const workflows = structuredClone(theWorkflows());
  const workflow = workflows[ciWorkflow];
  const [[, job] = []] = verifyingJobs(workflow);
  const verify = job?.steps?.find(runsVerify);
  if (job === undefined || verify === undefined) {
    throw new Error(`${ciWorkflow}: no job runs ${verifyCommand}.`);
  }
  change(workflow, job, verify);
  return workflows;
}

const decoyJob: Job = {
  "timeout-minutes": 5,
  "runs-on": "ubuntu-latest",
  steps: [{ run: "true" }],
};
const runner = "ubuntu-latest";

const verifySkipped: [string, Record<string, Workflow>][] = [
  ["a job-level if: false", ciWith((_, job) => Object.assign(job, { if: false }))],
  [
    "a job-level if that skips every pull request",
    ciWith((_, job) => Object.assign(job, { if: "github.event_name == 'push'" })),
  ],
  [
    "a job-level continue-on-error",
    ciWith((_, job) => Object.assign(job, { "continue-on-error": true })),
  ],
  [
    "a matrix whose only entry is excluded",
    ciWith((_, job) =>
      Object.assign(job, { strategy: { matrix: { os: [runner], exclude: [{ os: runner }] } } }),
    ),
  ],
  [
    "a pull_request trigger that ignores every path",
    ciWith((workflow) =>
      Object.assign(workflow, { on: { pull_request: { "paths-ignore": ["**"] } } }),
    ),
  ],
  [
    "a pull_request trigger limited to branches no pull request targets",
    ciWith((workflow) =>
      Object.assign(workflow, { on: { pull_request: { branches: ["nothing"] } } }),
    ),
  ],
  [
    "no push trigger, so nothing checks main after a merge",
    ciWith((workflow) => Object.assign(workflow, { on: { pull_request: null } })),
  ],
  [
    "a push trigger for other branches only",
    ciWith((workflow) =>
      Object.assign(workflow, { on: { pull_request: null, push: { branches: ["release"] } } }),
    ),
  ],
  [
    'a push trigger whose "!main" after main leaves main out',
    ciWith((workflow) =>
      Object.assign(workflow, {
        on: { pull_request: null, push: { branches: ["main", "!main"] } },
      }),
    ),
  ],
  [
    'a push trigger whose "!**" after main leaves every branch out',
    ciWith((workflow) =>
      Object.assign(workflow, { on: { pull_request: null, push: { branches: ["main", "!**"] } } }),
    ),
  ],
  [
    "a push trigger for main and every other branch",
    ciWith((workflow) =>
      Object.assign(workflow, { on: { pull_request: null, push: { branches: ["**"] } } }),
    ),
  ],
  [
    "a push trigger that ignores every path",
    ciWith((workflow) =>
      Object.assign(workflow, {
        on: { pull_request: null, push: { branches: ["main"], "paths-ignore": ["**"] } },
      }),
    ),
  ],
  [
    "a step-level continue-on-error on verify",
    ciWith((_, __, verify) => Object.assign(verify, { "continue-on-error": true })),
  ],
  [
    "a step-level if: false on verify",
    ciWith((_, __, verify) => Object.assign(verify, { if: false })),
  ],
  [
    "a step-level shell that ignores the command",
    ciWith((_, __, verify) => Object.assign(verify, { shell: "true {0}" })),
  ],
  [
    "a step-level working-directory",
    ciWith((_, __, verify) => Object.assign(verify, { "working-directory": "apps/playground" })),
  ],
  [
    "a job default shell that ignores the command",
    ciWith((_, job) => Object.assign(job, { defaults: { run: { shell: "true {0}" } } })),
  ],
  [
    "a workflow default shell that ignores the command",
    ciWith((workflow) => Object.assign(workflow, { defaults: { run: { shell: "true {0}" } } })),
  ],
  ["a job-level needs", ciWith((_, job) => Object.assign(job, { needs: ["lint"] }))],
  ["a job-level env", ciWith((_, job) => Object.assign(job, { env: { VP_SKIP: "1" } }))],
  [
    "a workflow-level env",
    ciWith((workflow) => Object.assign(workflow, { env: { VP_SKIP: "1" } })),
  ],
  [
    "a job-level concurrency that cancels in progress",
    ciWith((_, job) =>
      Object.assign(job, { concurrency: { group: "ci", "cancel-in-progress": true } }),
    ),
  ],
  [
    "a workflow-level concurrency that cancels in progress",
    ciWith((workflow) =>
      Object.assign(workflow, { concurrency: { group: "ci", "cancel-in-progress": true } }),
    ),
  ],
  [
    "a checkout of main instead of the pull request",
    ciWith((_, job) => {
      const [checkout] = job.steps ?? [];
      Object.assign(checkout, { with: { ...checkout?.with, ref: "main" } });
    }),
  ],
  [
    "a verify step without the private-term secret",
    ciWith((_, __, verify) => Reflect.deleteProperty(verify, "env")),
  ],
  [
    "no install of the browser engines",
    ciWith((_, job) => {
      job.steps = job.steps?.filter((step) => !step.run?.includes("playwright install"));
    }),
  ],
  [
    "no checkout",
    ciWith((_, job) => {
      job.steps = job.steps?.filter((step) => actionOf(step) !== "actions/checkout");
    }),
  ],
  [
    "the job renamed, with a decoy keyed verify that runs true",
    ciWith((workflow) => {
      const { verify: real, ...others } = workflow.jobs ?? {};
      workflow.jobs = { ...others, tests: real, verify: decoyJob };
    }),
  ],
  [
    "a decoy job named verify",
    ciWith((workflow) => {
      workflow.jobs = { ...workflow.jobs, decoy: { ...decoyJob, name: verifyJob } };
    }),
  ],
  [
    "a job keyed verify in another workflow",
    {
      ...ciWith(() => undefined),
      ".github/workflows/decoy.yml": {
        name: "Decoy",
        on: { pull_request: null },
        permissions: { contents: "read" },
        jobs: { verify: decoyJob },
      },
    },
  ],
];

test.for([
  ["no settings", { pull_request: null, push: null }],
  ["no branches", { pull_request: null, push: {} }],
] as const)(
  "the push rule, on a push trigger with %s, says that it runs on every branch's push",
  ([, on]) => {
    expect(triggerProblems(on, onEveryPushToMain)).toEqual([
      `push sets no branches, so it runs on every branch's push; give it branches: ["main"].`,
    ]);
  },
);

test.for(verifySkipped)("the verify job rule refuses %s", ([, workflows]) => {
  expect(verifyJobProblems(workflows)).not.toEqual([]);
});
