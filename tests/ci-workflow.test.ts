import { expect, test } from "vite-plus/test";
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
  type Step,
  vitePlusVersionProblems,
  type Workflow,
  workflowAt,
  writeScopes,
} from "#/tests/support/workflows.ts";
import { workflowFiles } from "#/tests/support/workspace.ts";
import {
  events,
  onEveryPullRequest,
  pullRequestEvent,
  triggerProblems,
} from "#/tests/support/triggers.ts";

const ciWorkflow = ".github/workflows/ci.yml";
const writesOnPurpose: Record<string, Record<string, string>> = {
  ".github/workflows/retarget-children.yml": { retarget: "pull-requests: write" },
  ".github/workflows/cancel-closed-runs.yml": { cancel: "actions: write" },
  ".github/workflows/skill-checks.yml": { "rerun-receipts-fresh": "actions: write" },
};
const automergeWorkflow = ".github/workflows/automerge.yml";
const secretsTheWorkflowsRead = ["OSECHI_PRIVATE_TERMS"];
const evidenceVideoWorkflow = ".github/workflows/evidence-video-pr.yml";
const webhookSecrets = [webhookUrlVariable, webhookSecretVariable];
const automergeSecret = "AUTOMERGE_TOKEN";
const secretsOfAWorkflow: Record<string, string[]> = {
  [evidenceVideoWorkflow]: webhookSecrets,
  [automergeWorkflow]: [automergeSecret],
};

test(
  "no job of any workflow can push to the repository or write to its pull requests or issues: each job's permissions, its own or its workflow's, are written out and grant nothing but read, but the job that retargets the children of a merged pull request, which writes pull requests alone, the job that runs a failed receipts-fresh run again and the job that cancels the runs of a closed pull request, which write actions alone",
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
        return writeScopes(given)
          .filter((scope) => writesOnPurpose[file]?.[name] !== scope)
          .map(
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

test(
  `no workflow reads a secret but ${secretsTheWorkflowsRead.join(", ")}, by name, and ${evidenceVideoWorkflow} alone reads ${webhookSecrets.join(" and ")} too and ${automergeWorkflow} alone ${automergeSecret}, so no token that could write reaches another job`,
  { tags: ["rule:automerge-label-enables-merge"] },
  () => {
    const violations = workflowFiles.flatMap((file) =>
      secretsReadIn(workflowAt(file), [
        ...secretsTheWorkflowsRead,
        ...(secretsOfAWorkflow[file] ?? []),
      ]).map((read) => `${file}: ${read}. Give a job no secret that could write.`),
    );

    expect(violations).toEqual([]);
  },
);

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
  `on every pull request, at its opening, at each push and at its reopening, one job, in a workflow of its own, runs ${newestReleasesCheck} and fails the run when the check fails: the pull_request trigger sets only types, the workflow sets only name, on, permissions, concurrency and jobs, the job sets only runs-on, timeout-minutes, steps and permissions, which only read, its steps are exactly the checkout, the setup and the check, setting nothing else but a name, and nothing reads a secret`,
  { tags: ["rule:pull-request-opening-push"] },
  () => {
    expect(newestCheckProblemsIn(theWorkflows())).toEqual([]);
  },
);

test(`the newest-release rule lets ${ciWorkflow}, whose jobs do not run that check, set env, defaults and run-name at the workflow level`, () => {
  const workflows = theWorkflows();
  const ci = {
    ...workflows[ciWorkflow],
    "run-name": "CI for ${{ github.ref_name }}",
    env: { FORCE_COLOR: "1" },
    defaults: { run: { shell: "bash" } },
  };

  expect(newestCheckProblemsIn({ ...workflows, [ciWorkflow]: ci })).toEqual([]);
});

test(
  "a gate workflow may set a concurrency that cancels the runs of a replaced pull request head, and its gate job check refuses one that shares a group between pull requests or never cancels",
  { tags: ["rule:workflow-superseded-run-cancelled"] },
  () => {
    const cancelling = {
      group: "${{ github.workflow }}-${{ github.event.pull_request.number }}",
      "cancel-in-progress": "${{ github.event.action == 'synchronize' }}",
    };
    const problemsOf = (concurrency: unknown) =>
      newestCheckProblems({
        ...workflowAt(".github/workflows/newest-releases-on-pr.yml"),
        concurrency,
      }).join("\n");
    expect(problemsOf(cancelling)).toBe("");
    expect(problemsOf({ ...cancelling, group: "ci" })).toContain(
      "gives pull requests 7 and 8 the same group",
    );
    expect(problemsOf({ ...cancelling, "cancel-in-progress": false })).toContain(
      "does not cancel the earlier run",
    );
  },
);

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
    "the workflow of the a job sets run-name; a gate job's workflow sets only name, on, permissions, concurrency, jobs.",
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
    "the workflow of the a job sets defaults; a gate job's workflow sets only name, on, permissions, concurrency, jobs.",
  ],
  [
    "a workflow env that reads the private-term list",
    aWorkflow({ workflow: { env: { T: "${{ secrets.OSECHI_PRIVATE_TERMS }}" } } }),
    "the workflow of the a job sets env; a gate job's workflow sets only name, on, permissions, concurrency, jobs.",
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
