import { isDeepStrictEqual } from "node:util";
import { resolve } from "node:path";
import { staticStorybookDirectory } from "#/apps/storybook/tests/support/test-servers.ts";
import { engineNames } from "#/scripts/browser-engines.ts";
import { commitSteps, hookCommand } from "#/scripts/pre-commit.ts";
import { rootManifest } from "#/scripts/repository.ts";
import { playgroundWorkers } from "#/scripts/worktree-run.ts";
import {
  events,
  onEveryPullRequest,
  onEveryPushToMain,
  triggerProblems,
} from "#/tests/support/triggers.ts";
import {
  actionOf,
  gateJobProblems,
  type Job,
  type Step,
  type Workflow,
} from "#/tests/support/workflows.ts";
import { firesEveryDay } from "#/tests/support/daily-workflow.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

export const ciWorkflow = ".github/workflows/ci.yml";
export const verifyJob = "verify";
export const otherEnginesJob = "e2e-other-engines";
export const webkitStoryShardsJob = "webkit-story-shards" as const;
export const pieceNames = [
  "static",
  "test",
  "stories",
  "stories-firefox",
  webkitStoryShardsJob,
  "stories-webkit",
  "e2e",
  otherEnginesJob,
  "storybook",
] as const;
export type PieceName = (typeof pieceNames)[number];

const uploadAction = "actions/upload-artifact";
const privateTermsEnv = { OSECHI_PRIVATE_TERMS: "${{ secrets.OSECHI_PRIVATE_TERMS }}" };
const browserSessionDiagnostics = {
  DEBUG: "vitest:browser:pool,vitest:browser:playwright,vitest:browser:api",
  VITEST_PW_DEBUG: "1",
};
const testShardEnv = {
  ...privateTermsEnv,
  OSECHI_PROPERTY_RUNS: "1000",
  OSECHI_STORIES_ELSEWHERE: "1",
  ...browserSessionDiagnostics,
};
const changedSince =
  "${{ github.event_name == 'pull_request' && format('origin/{0}', github.base_ref) || '' }}";
const enginesOfTheEntry = "${{ matrix.engines }}";
const e2eEnv = {
  ...privateTermsEnv,
  OSECHI_ENGINES: enginesOfTheEntry,
  OSECHI_E2E_CHANGED_SINCE: changedSince,
};
const storySpecDecision = {
  id: "affected",
  command: "node scripts/story-spec-affected.ts",
  env: { OSECHI_CHANGED_SINCE: changedSince },
};
const installOf = (engines: readonly string[]): string =>
  `vp exec playwright install --with-deps ${engines.join(" ")}`;
const installEngines = installOf(engineNames);
const installEnginesOfTheEntry = `vp exec playwright install --with-deps ${enginesOfTheEntry}`;
const storybookBuild = "vp run -F @osechi/storybook build-storybook";
const enginesOfTheE2eJob = ["chromium"];
const e2eJobs = [
  { name: "e2e", engines: enginesOfTheE2eJob },
  {
    name: otherEnginesJob,
    engines: engineNames.filter((engine) => !enginesOfTheE2eJob.includes(engine)),
  },
] as const;
const storySpec = "story spec";
export const storiesJobs = [
  {
    name: "stories",
    engines: ["chromium"],
    projects: ["stories*", storySpec],
    skippedBy: storySpecDecision,
    shardsFrom: undefined,
  },
  ...(["firefox", "webkit"] as const).map((engine) => ({
    name: `stories-${engine}` as const,
    engines: [engine],
    projects: ["stories*"],
    skippedBy: undefined,
    shardsFrom: engine === "webkit" ? webkitStoryShardsJob : undefined,
  })),
] as const;
type E2eJob = (typeof e2eJobs)[number];

const jobOfEveryRun = "static";
const onPushOrPullRequest = "(github.event_name == 'push' || github.event_name == 'pull_request')";
const onlyDailyOrByHand =
  "${{ github.event_name != 'push' && github.event_name != 'pull_request' }}";
const stateOfAFinishedJob = "success";
const gateScript = `for result in $RESULTS; do\n  test "$result" = ${stateOfAFinishedJob} || exit 1\ndone\n`;

const resultOf = (name: PieceName): string =>
  name === jobOfEveryRun
    ? `\${{ needs.${name}.result }}`
    : `\${{ ${onPushOrPullRequest} && needs.${name}.result == 'skipped' && 'success' || needs.${name}.result }}`;

export function verifyChain(): string[] {
  return (rootManifest().scripts?.verify ?? "").split(" && ");
}

type Chain = {
  lockfile: string;
  check: string;
  privateTerms: string;
  fallow: string;
  workflows: string;
  build: string;
  vitest: string;
  e2e: string[];
};

function chainOf(): Chain {
  const [lockfile, check, , privateTerms, fallow, workflows, build, vitest, ...e2e] = verifyChain();
  return { lockfile, check, privateTerms, fallow, workflows, build, vitest, e2e };
}

function projectsSelected(filters: readonly string[], name: string): boolean {
  const matches = (pattern: string): boolean =>
    new RegExp(`^${pattern.split("*").map(escaped).join(".*")}$`).test(name);
  const negated = filters
    .filter((filter) => filter.startsWith("!"))
    .map((filter) => filter.slice(1));
  const wanted = filters.filter((filter) => !filter.startsWith("!"));
  return !negated.some(matches) && (wanted.length === 0 || wanted.some(matches));
}

function escaped(text: string): string {
  return text.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
}

function projectFiltersOf(command: string): string[] {
  return [...command.matchAll(/--project '([^']+)'/g)].map(([, filter]) => filter);
}

function runOf(job: Job | undefined, marker: string): string {
  return (job?.steps ?? []).find((step) => step.run?.includes(marker))?.run?.trim() ?? "";
}

export function shardsOf(workflow: Workflow, job: PieceName): number[] {
  const matrix: unknown = (workflow.jobs?.[job]?.strategy as { matrix?: unknown } | undefined)
    ?.matrix;
  const shards: unknown =
    typeof matrix === "object" && matrix !== null ? Reflect.get(matrix, "shard") : undefined;
  return Array.isArray(shards) ? shards.map(Number) : [];
}

function shardProblems(job: PieceName, matrix: unknown): string[] {
  if (typeof matrix !== "object" || matrix === null) return [`the ${job} job has no matrix.`];
  const beyond = Object.keys(matrix).filter((key) => key !== "shard");
  const shards: unknown = Reflect.get(matrix, "shard");
  const wanted = Array.isArray(shards) ? shards.map((_, index) => index + 1) : [];
  return [
    ...beyond.map(
      (key) =>
        `the matrix of the ${job} job sets ${key}, which can leave a shard out; it sets only shard.`,
    ),
    ...(Array.isArray(shards) && shards.length > 0 && isDeepStrictEqual(shards, wanted)
      ? []
      : [`the shards of the ${job} job are ${JSON.stringify(shards)}, not 1 to a count.`]),
  ];
}

function shardsFromProblems(job: PieceName, from: PieceName, matrix: unknown): string[] {
  const wanted = { shard: `\${{ fromJSON(needs.${from}.outputs.shards) }}` };
  return isDeepStrictEqual(matrix, wanted)
    ? []
    : [
        `the ${job} job has the matrix ${JSON.stringify(matrix)}, not ${JSON.stringify(wanted)}, so its machines do not follow the story files.`,
      ];
}

const argumentsOfARun = /^(?:--target (\S+))?(?: ?--shard (\d+)\/(\d+))?(?: ?--workers (\d+))?$/;

type Slice = {
  target: string | undefined;
  index: number;
  total: number;
  workers: number | undefined;
};

function sliceOf(text: string): Slice | undefined {
  const [, target, index, total, workers] = argumentsOfARun.exec(text) ?? [];
  if (argumentsOfARun.exec(text) === null) return undefined;
  return {
    target,
    index: index === undefined ? 1 : Number(index),
    total: total === undefined ? 1 : Number(total),
    workers: workers === undefined ? undefined : Number(workers),
  };
}

type Entry = { script: string; arguments: string; engines: string; keys: string[] };

function entriesOf(include: unknown[]): Entry[] {
  return include.map((entry) => ({
    script: String(Reflect.get(Object(entry), "script")),
    arguments: String(Reflect.get(Object(entry), "arguments") ?? ""),
    engines: String(Reflect.get(Object(entry), "engines")),
    keys: Object.keys(Object(entry)),
  }));
}

function targetProblems(
  job: string,
  script: string,
  target: string,
  parts: readonly Slice[],
): string[] {
  const total = parts[0]?.total ?? 1;
  const seen = parts.map(({ index }) => index).sort((a, b) => a - b);
  const whole = Array.from({ length: total }, (_, index) => index + 1);
  const same = parts.every((part) => part.total === total);
  if (parts.length > 0 && same && isDeepStrictEqual(seen, whole)) return [];
  return [
    `the ${job} matrix does not run all of ${script}${target === "" ? "" : ` in ${target}`}: its slices are ${JSON.stringify(parts)}.`,
  ];
}

function scriptProblems(
  job: string,
  script: string,
  entries: readonly Entry[],
  engines: readonly string[],
): string[] {
  const slices = entries
    .filter((entry) => entry.script === script)
    .map((entry) => sliceOf(entry.arguments));
  const given = slices.filter((slice) => slice !== undefined);
  if (given.length !== slices.length) {
    return [
      `the ${job} matrix runs ${script} with arguments that are not --target, --shard and --workers, in that order and written with single spaces.`,
    ];
  }
  const byTarget = Map.groupBy(given, ({ target }) => target ?? "");
  const everyEngineAtOnce = byTarget.has("") && byTarget.size === 1;
  const workers = script === "e2e:run" ? playgroundWorkers : undefined;
  return [
    ...(given.some((slice) => slice.workers !== workers)
      ? [
          workers === undefined
            ? `the ${job} matrix gives ${script} --workers, which its config sets.`
            : `the ${job} matrix must give every ${script} entry --workers ${workers}.`,
        ]
      : []),
    ...(everyEngineAtOnce ? [""] : engines).flatMap((target) =>
      targetProblems(job, script, target, byTarget.get(target) ?? []),
    ),
    ...(!everyEngineAtOnce && byTarget.has("")
      ? [`the ${job} matrix runs ${script} without a target and in single engines too.`]
      : []),
  ];
}

function enginesProblems(
  job: string,
  { script, arguments: text, engines }: Entry,
  enginesOfTheJob: readonly string[],
): string[] {
  const target = sliceOf(text)?.target;
  const wanted = target === undefined ? enginesOfTheJob.join(" ") : target;
  return engines === wanted && (target === undefined || enginesOfTheJob.includes(target))
    ? []
    : [
        `the ${job} matrix entry for ${script} ${JSON.stringify(text)} installs and verifies ${JSON.stringify(engines)}, not ${JSON.stringify(wanted)}, the engine its arguments target or every engine of its job when they target none, ${JSON.stringify(enginesOfTheJob)}.`,
      ];
}

function matrixOfE2eProblems(
  job: string,
  scripts: readonly string[],
  engines: readonly string[],
): (matrix: unknown) => string[] {
  return (matrix) => {
    if (typeof matrix !== "object" || matrix === null) return [`the ${job} job has no matrix.`];
    const include: unknown = Reflect.get(matrix, "include");
    if (!Array.isArray(include)) return [`the matrix of the ${job} job has no include list.`];
    const entries = entriesOf(include);
    return [
      ...Object.keys(matrix)
        .filter((key) => key !== "include")
        .map((key) => `the matrix of the ${job} job sets ${key}, which can leave a run out.`),
      ...entries
        .filter(({ keys }) =>
          keys.some((key) => key !== "script" && key !== "arguments" && key !== "engines"),
        )
        .map(
          ({ script }) =>
            `an entry of the ${job} matrix for ${script} sets more than script, engines and arguments.`,
        ),
      ...entries.flatMap((entry) => enginesProblems(job, entry, engines)),
      ...entries
        .filter(({ script }) => !scripts.includes(script))
        .map(({ script }) => `the ${job} matrix runs ${script}, which no command of verify runs.`),
      ...scripts.flatMap((script) => scriptProblems(job, script, entries, engines)),
    ];
  };
}

function uploadProblems(job: Job | undefined): string[] {
  const uploads = (job?.steps ?? []).filter((step) => actionOf(step) === uploadAction);
  const [upload] = uploads;
  if (uploads.length !== 1 || upload === undefined) {
    return [`the storybook job has ${uploads.length} ${uploadAction} steps, not one.`];
  }
  const found = {
    path: resolve(repositoryRoot, String(upload.with?.path)),
    ifNoFilesFound: upload.with?.["if-no-files-found"],
    keptForDays: Number.isInteger(upload.with?.["retention-days"])
      ? Number(upload.with?.["retention-days"]) > 0
      : false,
    condition: upload.if,
    continuesOnError: (upload["continue-on-error"] ?? false) !== false,
    isTheLastStep: job?.steps?.at(-1) === upload,
  };
  const wanted = {
    path: staticStorybookDirectory,
    ifNoFilesFound: "error",
    keptForDays: true,
    condition: undefined,
    continuesOnError: false,
    isTheLastStep: true,
  };
  return isDeepStrictEqual(found, wanted)
    ? []
    : [
        `the storybook job must upload the static build in its last step, with no if, with if-no-files-found: error and a whole number of retention-days, and no continue-on-error; it has ${JSON.stringify(found)}.`,
      ];
}

const traceUpload = {
  if: "${{ failure() }}",
  uses: uploadAction,
  with: {
    name: "${{ github.job }}-${{ strategy.job-index }}",
    path: ".e2e/results",
    "include-hidden-files": true,
    "if-no-files-found": "ignore",
    "retention-days": 14,
  },
};

function traceUploadProblems(name: PieceName, job: Job | undefined): string[] {
  const last = job?.steps?.at(-1);
  const found = last === undefined ? undefined : { ...last, uses: actionOf(last) };
  return isDeepStrictEqual(found, traceUpload)
    ? []
    : [
        `the ${name} job's last step must keep the trace of a failed run with ${JSON.stringify(traceUpload)}; it is ${JSON.stringify(found)}.`,
      ];
}

function gateStepsProblems(steps: Step[]): string[] {
  const [checkout, setUp, step, ...rest] = steps;
  return [
    ...(checkout !== undefined &&
    actionOf(checkout) === "actions/checkout" &&
    setUp !== undefined &&
    actionOf(setUp) === "voidzero-dev/setup-vp" &&
    Reflect.get(setUp.with ?? {}, "run-install") === false
      ? []
      : [
          `the ${verifyJob} job checks out the repository and sets up Vite+ without an install, so the Node version file it names exists.`,
        ]),
    ...(rest.length === 0 && step !== undefined && Object.keys(step).sort().join() === "env,run"
      ? []
      : [
          `the ${verifyJob} job has a checkout, a Vite+ setup and then one step that sets only run and env.`,
        ]),
  ];
}

function gateProblems(workflow: Workflow): string[] {
  const needs = Object.keys(workflow.jobs ?? {}).filter((name) => name !== verifyJob);
  const job: Job = workflow.jobs?.[verifyJob] ?? {};
  const keys = Object.keys(job).sort();
  const wantedKeys = ["if", "needs", "runs-on", "steps", "timeout-minutes"];
  const step = job.steps?.[2];
  const run = typeof step?.run === "string" ? step.run : "";
  const results = isDeepStrictEqual(step?.env, {
    RESULTS: pieceNames.map(resultOf).join(" "),
  });
  const needed = Array.isArray(job.needs) ? job.needs.map(String) : [];
  return [
    ...(keys.every((key) => wantedKeys.includes(key))
      ? []
      : [
          `the ${verifyJob} job sets ${keys.filter((key) => !wantedKeys.includes(key)).join(", ")}; it sets only ${wantedKeys.join(", ")}.`,
        ]),
    ...(isDeepStrictEqual([...needed].sort(), [...needs].sort())
      ? []
      : [
          `the ${verifyJob} job needs ${JSON.stringify(needed)}, not every other job of the workflow, ${JSON.stringify(needs)}.`,
        ]),
    ...(job.if === "${{ always() }}"
      ? []
      : [
          `the ${verifyJob} job has if ${JSON.stringify(job.if)}, not "\${{ always() }}": a failed job it needs would skip it, and a skipped required check passes.`,
        ]),
    ...(typeof job["timeout-minutes"] === "number"
      ? []
      : [`give the ${verifyJob} job timeout-minutes.`]),
    ...gateStepsProblems(job.steps ?? []),
    ...(results && run === gateScript
      ? []
      : [
          `the ${verifyJob} job's step must fail unless the result of every job is ${stateOfAFinishedJob}, but for a job other than ${jobOfEveryRun} that a push or a pull request skips.`,
        ]),
  ];
}

function dailyRunProblems(on: unknown): string[] {
  const { schedule = [] } = Object(on) as { schedule?: { cron?: string }[] };
  const fires = schedule.some(({ cron }) => firesEveryDay(cron));
  return [
    ...(fires
      ? []
      : [
          "no schedule entry fires every day, so nothing runs the tests on main, whose pushes and pull requests skip them.",
        ]),
    ...(events(on).includes("workflow_dispatch")
      ? []
      : ["the workflow cannot be started by hand."]),
  ].map((problem) => `${ciWorkflow}: ${problem}`);
}

function chainProblems(workflow: Workflow): string[] {
  const commands = Object.values(workflow.jobs ?? {}).flatMap((job) =>
    (job.steps ?? []).flatMap((step: Step) =>
      typeof step.run === "string" ? [step.run.trim()] : [],
    ),
  );
  const run = commands.flatMap((command) =>
    command === hookCommand ? commitSteps.map(({ name }) => name) : [command],
  );
  const matrix: unknown = (workflow.jobs?.e2e?.strategy as { matrix?: unknown } | undefined)
    ?.matrix;
  const include: unknown =
    typeof matrix === "object" && matrix !== null ? Reflect.get(matrix, "include") : [];
  const matrixScripts = Array.isArray(include)
    ? include.map((entry: unknown) => String(Reflect.get(Object(entry), "script")))
    : [];
  return verifyChain()
    .filter(
      (element) =>
        !run.some((command) => command === element || command.startsWith(`${element} `)) &&
        !(element.startsWith("vp run ") && matrixScripts.includes(element.slice("vp run ".length))),
    )
    .map((element) => `no job of ${ciWorkflow} runs ${element}, a command of verify.`);
}

function projectProblems(workflow: Workflow, names: readonly string[]): string[] {
  return storiesJobs.flatMap(({ name: job, projects }) => {
    const filters = projectFiltersOf(runOf(workflow.jobs?.[job], chainOf().vitest));
    const readsRecords = projects.some((project) => project === storySpec);
    const wanted = names.filter(
      (name) => name.startsWith("stories") || (readsRecords && name === storySpec),
    );
    const selected = names.filter((name) => projectsSelected(filters, name));
    return isDeepStrictEqual(selected, wanted)
      ? []
      : [
          `the ${job} job runs the projects ${JSON.stringify(selected)}, not ${JSON.stringify(wanted)}. The story spec reads the records of the stories Chromium ran in its own run, so it runs only there.`,
        ];
  });
}

export function verifyJobsProblems(
  workflows: Record<string, Workflow>,
  projectNames: readonly string[],
): string[] {
  const ci = workflows[ciWorkflow] ?? {};
  const chain = chainOf();
  const shards = shardsOf(ci, "test").length;
  const jobNames = Object.keys(ci.jobs ?? {});
  const e2eScripts = chain.e2e.map((command) => command.replace(/^vp run /, ""));
  const decoys = Object.entries(workflows).flatMap(([file, { jobs = {} }]) =>
    Object.entries(jobs)
      .filter(
        ([key, job]) =>
          (key === verifyJob || job.name === verifyJob) &&
          !(file === ciWorkflow && key === verifyJob),
      )
      .map(
        ([key]) =>
          `${file}: the ${key} job is keyed or named ${verifyJob}; only the job of ${ciWorkflow} that gathers the others may be.`,
      ),
  );
  const piece = (
    name: PieceName,
    command: string,
    options: Parameters<typeof gateJobProblems>[3],
  ) => gateJobProblems(ci, name, command, options);
  return [
    ...(isDeepStrictEqual([...jobNames].sort(), [...pieceNames, verifyJob].sort())
      ? []
      : [
          `${ciWorkflow}: the jobs are ${JSON.stringify(jobNames)}, not ${JSON.stringify([...pieceNames, verifyJob])}.`,
        ]),
    ...[onEveryPullRequest, onEveryPushToMain]
      .flatMap((rule) => triggerProblems(ci.on, rule))
      .map((problem) => `${ciWorkflow}: ${problem}`),
    ...dailyRunProblems(ci.on),
    ...piece("static", chain.privateTerms, {
      env: privateTermsEnv,
      runsBeforeTheGate: [chain.lockfile, hookCommand, chain.fallow, chain.workflows],
    }),
    ...piece("test", `${chain.vitest} --shard=\${{ matrix.shard }}/${shards}`, {
      env: testShardEnv,
      runsBeforeTheGate: [installEngines, chain.build],
      matrixProblems: (matrix) => shardProblems("test", matrix),
      onlyIf: onlyDailyOrByHand,
    }),
    ...piece(webkitStoryShardsJob, 'node scripts/webkit-story-shards.ts >> "$GITHUB_OUTPUT"', {
      gateId: "shards",
      wiring: { outputs: { shards: "${{ steps.shards.outputs.shards }}" } },
      onlyIf: onlyDailyOrByHand,
    }),
    ...storiesJobs.flatMap(({ name, engines, projects, skippedBy, shardsFrom }) =>
      piece(
        name,
        [
          chain.vitest,
          ...projects.map((project) => `--project '${project}'`),
          ...(shardsFrom === undefined ? [] : ["--shard=${{ matrix.shard }}"]),
        ].join(" "),
        {
          env: {
            ...privateTermsEnv,
            OSECHI_ENGINES: engines.join(" "),
            ...browserSessionDiagnostics,
          },
          runsBeforeTheGate: [installOf(engines), chain.build],
          onlyIf: onlyDailyOrByHand,
          ...(skippedBy === undefined ? {} : { skippedBy }),
          ...(shardsFrom === undefined
            ? {}
            : {
                wiring: { needs: shardsFrom },
                matrixProblems: (matrix: unknown) => shardsFromProblems(name, shardsFrom, matrix),
              }),
        },
      ),
    ),
    ...e2eJobs.flatMap(({ name, engines }) =>
      piece(name, "vp run ${{ matrix.script }} ${{ matrix.arguments }}", {
        env: e2eEnv,
        runsBeforeTheGate: [installEnginesOfTheEntry, chain.build],
        matrixProblems: matrixOfE2eProblems(name, e2eScripts, engines),
        stepsAfterTheGate: 1,
        onlyIf: onlyDailyOrByHand,
      }),
    ),
    ...piece("storybook", storybookBuild, {
      runsBeforeTheGate: [chain.build],
      stepsAfterTheGate: 1,
      onlyIf: onlyDailyOrByHand,
    }),
    ...uploadProblems(ci.jobs?.storybook),
    ...e2eJobs.flatMap(({ name }) => traceUploadProblems(name, ci.jobs?.[name])),
    ...gateProblems(ci),
    ...chainProblems(ci),
    ...projectProblems(ci, projectNames),
    ...decoys,
  ].map((problem) => (problem.startsWith(".github") ? problem : `${ciWorkflow}: ${problem}`));
}

export type VerifyJobsClause =
  | "component-primitive-behaves"
  | "e2e-run-affected-tests"
  | "pull-request-after-vp"
  | "pull-request-push-main";

function prefixed(problem: string): string {
  return problem.startsWith(".github") ? problem : `${ciWorkflow}: ${problem}`;
}

function jobOf(workflow: Workflow, name: string): Job | undefined {
  return workflow.jobs?.[name];
}

function runStepsOf(job: Job | undefined): Step[] {
  return (job?.steps ?? []).filter((step) => typeof step.run === "string");
}

function e2eEngineProblems(
  jobs: NonNullable<Workflow["jobs"]>,
  { name, engines }: E2eJob,
): string[] {
  const job = jobs[name];
  const install = runStepsOf(job).find((step) => step.run?.includes("playwright install"));
  const run = runStepsOf(job).find((step) => step.run?.includes("matrix.script"));
  const matrix: unknown = (job?.strategy as { matrix?: unknown } | undefined)?.matrix;
  const include: unknown =
    typeof matrix === "object" && matrix !== null ? Reflect.get(matrix, "include") : undefined;
  const entries = Array.isArray(include) ? entriesOf(include) : [];
  return [
    ...(install?.run?.trim() === installEnginesOfTheEntry
      ? []
      : [
          `the ${name} job does not install the engines of its entry with ${installEnginesOfTheEntry}.`,
        ]),
    ...(run?.env !== undefined &&
    typeof run.env === "object" &&
    run.env !== null &&
    Reflect.get(run.env, "OSECHI_ENGINES") === enginesOfTheEntry
      ? []
      : [
          `the ${name} run does not give enginesToVerify the engines of its entry as OSECHI_ENGINES ${JSON.stringify(enginesOfTheEntry)}.`,
        ]),
    ...entries.flatMap((entry) => enginesProblems(name, entry, engines)),
    ...(Array.isArray(include) ? [] : [`the ${name} job has no matrix include list of engines.`]),
  ];
}

function engineInstallProblems(workflow: Workflow): string[] {
  const jobs = workflow.jobs ?? {};
  const named = [{ name: "test", engines: engineNames }, ...storiesJobs].flatMap(
    ({ name, engines }) => {
      const wanted = installOf(engines);
      const install = runStepsOf(jobs[name]).find((step) =>
        step.run?.includes("playwright install"),
      );
      return install?.run?.trim() === wanted
        ? []
        : [`the ${name} job does not install its engines with ${wanted}.`];
    },
  );
  return [...named, ...e2eJobs.flatMap((job) => e2eEngineProblems(jobs, job))].map(prefixed);
}

function affectedE2eProblems(workflow: Workflow): string[] {
  const e2eRun = runStepsOf(jobOf(workflow, "e2e")).find((step) =>
    step.run?.includes("matrix.script"),
  );
  const given =
    e2eRun?.env !== undefined && typeof e2eRun.env === "object" && e2eRun.env !== null
      ? Reflect.get(e2eRun.env, "OSECHI_E2E_CHANGED_SINCE")
      : undefined;
  return given === changedSince
    ? []
    : [
        prefixed(
          `the e2e run does not set OSECHI_E2E_CHANGED_SINCE to ${JSON.stringify(changedSince)}.`,
        ),
      ];
}

function storybookUploadProblems(workflow: Workflow): string[] {
  const job = jobOf(workflow, "storybook");
  const build = runStepsOf(job).find((step) => step.run?.trim() === storybookBuild);
  const verifyNeeds = jobOf(workflow, verifyJob)?.needs;
  const needed = Array.isArray(verifyNeeds) ? verifyNeeds.map(String) : [];
  return [
    ...(job === undefined ? ["the workflow has no storybook job."] : []),
    ...(build === undefined
      ? [
          `the storybook job does not run ${storybookBuild}, the static build the interface test runs.`,
        ]
      : []),
    ...uploadProblems(job),
    ...(needed.includes("storybook")
      ? []
      : [`the ${verifyJob} job does not need the storybook job.`]),
  ].map(prefixed);
}

export function verifyJobsProblemsOfClause(
  workflows: Record<string, Workflow>,
  projectNames: readonly string[],
  clause: VerifyJobsClause,
): string[] {
  const ci = workflows[ciWorkflow] ?? {};
  switch (clause) {
    case "component-primitive-behaves":
      return engineInstallProblems(ci);
    case "e2e-run-affected-tests":
      return affectedE2eProblems(ci);
    case "pull-request-after-vp":
      return storybookUploadProblems(ci);
    case "pull-request-push-main":
      return verifyJobsProblems(workflows, projectNames);
    default: {
      const exhaustive: never = clause;
      return exhaustive;
    }
  }
}
