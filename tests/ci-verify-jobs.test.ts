import { expect, test } from "vite-plus/test";
import { engineNames } from "#/scripts/browser-engines.ts";
import { hookCommand } from "#/scripts/pre-commit.ts";
import { configuredProjectNames } from "#/vite.config.ts";
import {
  ciWorkflow,
  otherEnginesJob,
  pieceNames,
  storiesJobs,
  type PieceName,
  verifyChain,
  verifyJob,
  verifyJobsProblems,
  verifyJobsProblemsOfClause,
  type VerifyJobsClause,
} from "#/tests/support/verify-jobs.ts";
import { type Job, type Step, type Workflow, workflowAt } from "#/tests/support/workflows.ts";
import { workflowFiles } from "#/tests/support/workspace.ts";

function theWorkflows(): Record<string, Workflow> {
  return Object.fromEntries(workflowFiles.map((file) => [file, workflowAt(file)]));
}

function problemsOf(workflows: Record<string, Workflow>): string[] {
  return verifyJobsProblems(workflows, configuredProjectNames());
}

function problemsOfClause(workflows: Record<string, Workflow>, clause: VerifyJobsClause): string[] {
  return verifyJobsProblemsOfClause(workflows, configuredProjectNames(), clause);
}

test(
  "CI installs every engine a job names, and all three when it names none, and gives those engines to enginesToVerify as OSECHI_ENGINES",
  { tags: ["rule:component-primitive-behaves"] },
  () => {
    expect(problemsOfClause(theWorkflows(), "component-primitive-behaves")).toEqual([]);
  },
);

test(
  "CI's e2e job sets OSECHI_E2E_CHANGED_SINCE so a run for a pull request takes only the e2e tests a changed file reaches",
  { tags: ["rule:e2e-run-affected-tests"] },
  () => {
    expect(problemsOfClause(theWorkflows(), "e2e-run-affected-tests")).toEqual([]);
  },
);

test(
  "the storybook job builds the static Storybook and uploads it, and verify needs that job",
  { tags: ["rule:pull-request-after-vp"] },
  () => {
    expect(problemsOfClause(theWorkflows(), "pull-request-after-vp")).toEqual([]);
  },
);

test(
  `the job keyed ${verifyJob} of ${ciWorkflow}, the check the branch rules require, gathers every other job of the workflow, which together run each command of vp run verify every day and by hand, and of which only static runs on a pull request and on a push to main, and no other job of any workflow is keyed or named ${verifyJob}`,
  { tags: ["rule:pull-request-push-main"] },
  () => {
    expect(problemsOf(theWorkflows())).toEqual([]);
    expect(problemsOfClause(theWorkflows(), "pull-request-push-main")).toEqual([]);
  },
);

test("the commands of vp run verify are the ones this test expects, so a new command asks for a job", () => {
  expect(verifyChain()).toEqual([
    "vp run check:lockfile",
    "vp check --deny-warnings",
    "vp run lint:solid",
    "vp run check:private-terms",
    "vp run check:fallow",
    "vp run check:workflows",
    "vp run build:packages",
    "OSECHI_PACKAGES_BUILT=production vp test",
    "vp run e2e:run",
    "vp run e2e:dev",
    "vp run e2e:agents",
    "vp run e2e:storybook",
    "vp run e2e:stylex",
  ]);
});

type Change = (workflow: Workflow, job: Job, gate: Step) => void;

function ciWith(
  change: Change,
  piece: PieceName | typeof verifyJob = "static",
): Record<string, Workflow> {
  const workflows = structuredClone(theWorkflows());
  const workflow = workflows[ciWorkflow];
  const job = workflow.jobs?.[piece];
  const gate = [...(job?.steps ?? [])]
    .reverse()
    .find((step) => typeof step.run === "string" && step.uses === undefined);
  if (job === undefined || gate === undefined) throw new Error(`${ciWorkflow}: no ${piece} job.`);
  change(workflow, job, gate);
  return workflows;
}

test(
  "the static job runs vp check --deny-warnings and vp run lint:solid of verify only inside the pre-commit hook's script, so without that step no job runs them",
  { tags: ["rule:pull-request-push-main"] },
  () => {
    const withoutTheHook = ciWith((_, job) => {
      job.steps = (job.steps ?? []).filter((step) => step.run?.trim() !== hookCommand);
    });

    expect(problemsOf(withoutTheHook)).toEqual(
      expect.arrayContaining(
        ["vp check --deny-warnings", "vp run lint:solid"].map(
          (command) =>
            `${ciWorkflow}: no job of ${ciWorkflow} runs ${command}, a command of verify.`,
        ),
      ),
    );
  },
);

const decoyJob: Job = {
  "timeout-minutes": 5,
  "runs-on": "ubuntu-latest",
  steps: [{ run: "true" }],
};
const runner = "ubuntu-latest";

const skippedInAPiece: [string, Change][] = [
  ["a job-level if: false", (_, job) => Object.assign(job, { if: false })],
  [
    "a job-level if that skips every pull request",
    (_, job) => Object.assign(job, { if: "github.event_name == 'push'" }),
  ],
  ["a job-level continue-on-error", (_, job) => Object.assign(job, { "continue-on-error": true })],
  [
    "a matrix whose only entry is excluded",
    (_, job) =>
      Object.assign(job, { strategy: { matrix: { os: [runner], exclude: [{ os: runner }] } } }),
  ],
  [
    "a step-level continue-on-error",
    (_, __, gate) => Object.assign(gate, { "continue-on-error": true }),
  ],
  ["a step-level if: false", (_, __, gate) => Object.assign(gate, { if: false })],
  [
    "a step-level shell that ignores the command",
    (_, __, gate) => Object.assign(gate, { shell: "true {0}" }),
  ],
  [
    "a step-level working-directory",
    (_, __, gate) => Object.assign(gate, { "working-directory": "apps/playground" }),
  ],
  [
    "a job default shell that ignores the command",
    (_, job) => Object.assign(job, { defaults: { run: { shell: "true {0}" } } }),
  ],
  ["a job-level env", (_, job) => Object.assign(job, { env: { VP_SKIP: "1" } })],
  [
    "a job-level concurrency that cancels in progress",
    (_, job) => Object.assign(job, { concurrency: { group: "ci", "cancel-in-progress": true } }),
  ],
  [
    "a checkout of main instead of the pull request",
    (_, job) => {
      const [checkout] = job.steps ?? [];
      Object.assign(checkout, { with: { ...checkout?.with, ref: "main" } });
    },
  ],
  [
    "no checkout",
    (_, job) => {
      job.steps = job.steps?.slice(1);
    },
  ],
  [
    "the gate command weakened",
    (_, __, gate) => {
      gate.run = `${gate.run} || true`;
    },
  ],
];

test.for(
  pieceNames.flatMap((piece) =>
    skippedInAPiece.map(([what, change]) => [piece, what, change] as const),
  ),
)("the verify jobs rule refuses, in the %s job, %s", ([piece, , change]) => {
  expect(problemsOf(ciWith(change, piece))).not.toEqual([]);
});

const skippedWorkflowWide: [string, Change][] = [
  [
    "a pull_request trigger that ignores every path",
    (workflow) => Object.assign(workflow, { on: { pull_request: { "paths-ignore": ["**"] } } }),
  ],
  [
    "a pull_request trigger limited to branches no pull request targets",
    (workflow) => Object.assign(workflow, { on: { pull_request: { branches: ["nothing"] } } }),
  ],
  [
    "no push trigger, so nothing checks main after a merge",
    (workflow) => Object.assign(workflow, { on: { pull_request: null } }),
  ],
  [
    "a push trigger for other branches only",
    (workflow) =>
      Object.assign(workflow, { on: { pull_request: null, push: { branches: ["release"] } } }),
  ],
  [
    'a push trigger whose "!main" after main leaves main out',
    (workflow) =>
      Object.assign(workflow, {
        on: { pull_request: null, push: { branches: ["main", "!main"] } },
      }),
  ],
  [
    "a push trigger for main and every other branch",
    (workflow) =>
      Object.assign(workflow, { on: { pull_request: null, push: { branches: ["**"] } } }),
  ],
  [
    "a push trigger that ignores every path",
    (workflow) =>
      Object.assign(workflow, {
        on: { pull_request: null, push: { branches: ["main"], "paths-ignore": ["**"] } },
      }),
  ],
  [
    "no schedule, so nothing runs the tests on main",
    (workflow) => Reflect.deleteProperty(Object(workflow.on), "schedule"),
  ],
  [
    "a schedule that fires on one day of the week only",
    (workflow) => Object.assign(Object(workflow.on), { schedule: [{ cron: "17 17 * * 1" }] }),
  ],
  [
    "no start by hand",
    (workflow) => Reflect.deleteProperty(Object(workflow.on), "workflow_dispatch"),
  ],
  ...[
    "test",
    "stories",
    "stories-firefox",
    "webkit-story-shards",
    "stories-webkit",
    "e2e",
    "storybook",
  ].map((name): [string, (workflow: Workflow) => void] => [
    `a ${name} job that every pull request and push to main runs`,
    (workflow) => Reflect.deleteProperty(workflow.jobs?.[name] ?? {}, "if"),
  ]),
  [
    "an e2e job that the daily run skips",
    (workflow) =>
      Object.assign(workflow.jobs?.e2e ?? {}, {
        if: "${{ github.event_name == 'pull_request' }}",
      }),
  ],
  [
    "a workflow default shell that ignores the command",
    (workflow) => Object.assign(workflow, { defaults: { run: { shell: "true {0}" } } }),
  ],
  ["a workflow-level env", (workflow) => Object.assign(workflow, { env: { VP_SKIP: "1" } })],
  [
    "a workflow-level concurrency that cancels in progress",
    (workflow) =>
      Object.assign(workflow, { concurrency: { group: "ci", "cancel-in-progress": true } }),
  ],
];

test.for(skippedWorkflowWide)("the verify jobs rule refuses %s", ([, change]) => {
  expect(problemsOf(ciWith(change))).not.toEqual([]);
});

const gatheredWrongly: [string, Change][] = [
  [
    "a verify job without if: always(), which a failed job would skip and a skipped check passes",
    (workflow) => {
      Reflect.deleteProperty(workflow.jobs?.[verifyJob] ?? {}, "if");
    },
  ],
  [
    "a verify job with an if that skips a push",
    (workflow) => {
      Object.assign(workflow.jobs?.[verifyJob] ?? {}, {
        if: "${{ always() && github.event_name == 'pull_request' }}",
      });
    },
  ],
  [
    "a verify job that does not need the e2e job",
    (workflow) => {
      Object.assign(workflow.jobs?.[verifyJob] ?? {}, {
        needs: ["static", "test", "stories", "storybook"],
      });
    },
  ],
  [
    "a verify job that needs nothing",
    (workflow) => {
      Reflect.deleteProperty(workflow.jobs?.[verifyJob] ?? {}, "needs");
    },
  ],
  [
    "a verify job that continues on error",
    (workflow) => {
      Object.assign(workflow.jobs?.[verifyJob] ?? {}, { "continue-on-error": true });
    },
  ],
  [
    "a verify step that passes whatever the results",
    (workflow) => {
      Object.assign(workflow.jobs?.[verifyJob]?.steps?.[2] ?? {}, { run: "true" });
    },
  ],
  [
    "a verify step that reads other results",
    (workflow) => {
      Object.assign(workflow.jobs?.[verifyJob]?.steps?.[2] ?? {}, { env: { RESULTS: "success" } });
    },
  ],
  [
    "a verify step that takes a skipped e2e job for success in the daily run",
    (workflow) => {
      const step = workflow.jobs?.[verifyJob]?.steps?.[2];
      const env = Object(step?.env) as { RESULTS: string };
      env.RESULTS = env.RESULTS.replace(
        "(github.event_name == 'push' || github.event_name == 'pull_request') && needs.e2e.result",
        "needs.e2e.result",
      );
    },
  ],
  [
    "a verify step that takes skipped for success",
    (workflow) => {
      Object.assign(workflow.jobs?.[verifyJob]?.steps?.[2] ?? {}, {
        run: 'for result in $RESULTS; do\n  test "$result" = failure || exit 1\ndone\n',
      });
    },
  ],
  [
    "a verify step that reassigns the results before it reads them",
    (workflow) => {
      Object.assign(workflow.jobs?.[verifyJob]?.steps?.[2] ?? {}, {
        run: 'RESULTS=success\nfor result in $RESULTS; do\n  test "$result" = success || exit 1\ndone\n',
      });
    },
  ],
  [
    "a verify job that checks out nothing",
    (workflow) => {
      Object.assign(workflow.jobs?.[verifyJob]?.steps?.[0] ?? {}, {
        uses: "actions/cache@v4",
      });
    },
  ],
  [
    "a verify job that installs the dependencies it never uses",
    (workflow) => {
      Reflect.deleteProperty(workflow.jobs?.[verifyJob]?.steps?.[1]?.with ?? {}, "run-install");
    },
  ],
  [
    "a job that no job gathers",
    (workflow) => {
      Object.assign(workflow.jobs ?? {}, { extra: decoyJob });
    },
  ],
  [
    "a piece job left out",
    (workflow) => {
      Reflect.deleteProperty(workflow.jobs ?? {}, "stories");
    },
  ],
];

test.for(gatheredWrongly)("the verify jobs rule refuses %s", ([, change]) => {
  expect(problemsOf(ciWith(change))).not.toEqual([]);
});

const matrixBroken: [string, PieceName | typeof verifyJob, Change][] = [
  [
    "a test matrix that cancels the other shards when one fails",
    "test",
    (_, job) => {
      Reflect.deleteProperty(job.strategy as object, "fail-fast");
    },
  ],
  [
    "a shard left out of the test matrix",
    "test",
    (_, job) => Object.assign(job, { strategy: { matrix: { shard: [1, 2, 3] } } }),
  ],
  [
    "a test matrix that excludes a shard",
    "test",
    (_, job) =>
      Object.assign(job, {
        strategy: { matrix: { shard: [1, 2, 3, 4], exclude: [{ shard: 4 }] } },
      }),
  ],
  [
    "an e2e matrix of the other engines without the webkit half of the playground",
    otherEnginesJob,
    (_, job) => {
      const matrix = (job.strategy as { matrix: { include: { arguments: string }[] } }).matrix;
      matrix.include = matrix.include.filter(
        ({ arguments: given }) => !given.includes("webkit --shard 2/3"),
      );
    },
  ],
  [
    "an e2e matrix of the first engine that also runs firefox",
    "e2e",
    (_, job) => {
      const matrix = (job.strategy as { matrix: { include: object[] } }).matrix;
      matrix.include.push({
        script: "e2e:storybook",
        engines: "firefox",
        arguments: "--target firefox",
      });
    },
  ],
  [
    "a job of the other engines that a pull request starts",
    otherEnginesJob,
    (_, job) => Object.assign(job, { if: "${{ github.event_name != 'push' }}" }),
  ],
  [
    "a verify job that passes when the daily run skips the other engines",
    verifyJob,
    (_, __, gate) => {
      const env = Object(gate.env);
      env.RESULTS = String(env.RESULTS).replace(
        "(github.event_name == 'push' || github.event_name == 'pull_request') && needs.e2e-other-engines.result",
        "needs.e2e-other-engines.result",
      );
    },
  ],
  [
    "an e2e matrix that runs the playground with one worker",
    "e2e",
    (_, job) => {
      const matrix = (job.strategy as { matrix: { include: { arguments: string }[] } }).matrix;
      for (const entry of matrix.include) {
        entry.arguments = entry.arguments.replace(/ ?--workers \d+/, "");
      }
    },
  ],
  [
    "an e2e matrix that runs the playground with four workers",
    "e2e",
    (_, job) => {
      const matrix = (job.strategy as { matrix: { include: { arguments: string }[] } }).matrix;
      for (const entry of matrix.include) {
        entry.arguments = entry.arguments.replace("--workers 2", "--workers 4");
      }
    },
  ],
  [
    "an e2e matrix that gives the stylex run a worker count its config already sets",
    "e2e",
    (_, job) => {
      const matrix = (
        job.strategy as { matrix: { include: { script: string; arguments: string }[] } }
      ).matrix;
      for (const entry of matrix.include.filter(({ script }) => script === "e2e:stylex")) {
        entry.arguments = "--workers 2";
      }
    },
  ],
  [
    "an e2e matrix without the stylex run",
    "e2e",
    (_, job) => {
      const matrix = (job.strategy as { matrix: { include: { script: string }[] } }).matrix;
      matrix.include = matrix.include.filter(({ script }) => script !== "e2e:stylex");
    },
  ],
  [
    "an e2e matrix that excludes a run",
    "e2e",
    (_, job) => {
      Object.assign((job.strategy as { matrix: object }).matrix, {
        exclude: [{ script: "e2e:dev" }],
      });
    },
  ],
  [
    "an e2e entry that installs an engine its target does not drive",
    "e2e",
    (_, job) => {
      const matrix = (job.strategy as { matrix: { include: { engines: string }[] } }).matrix;
      matrix.include[0].engines = "chromium firefox";
    },
  ],
  [
    "an e2e entry whose engines name another engine than its target",
    "e2e",
    (_, job) => {
      const matrix = (job.strategy as { matrix: { include: { engines: string }[] } }).matrix;
      matrix.include[0].engines = "webkit";
    },
  ],
  [
    "an e2e entry without engines",
    "e2e",
    (_, job) => {
      const matrix = (job.strategy as { matrix: { include: { engines?: string }[] } }).matrix;
      delete matrix.include[0].engines;
    },
  ],
  [
    "an e2e job that installs every engine whatever its entry drives",
    "e2e",
    (_, job) => {
      const install = job.steps?.find((step) => step.run?.includes("playwright install"));
      if (install !== undefined)
        install.run = "vp exec playwright install --with-deps chromium firefox webkit";
    },
  ],
  [
    "an e2e run that does not tell the config which engines are installed",
    "e2e",
    (_, job) => {
      const run = job.steps?.find((step) => step.run?.includes("matrix.script"));
      if (run?.env !== undefined) delete (run.env as Record<string, unknown>).OSECHI_ENGINES;
    },
  ],
];

test.for(matrixBroken)("the verify jobs rule refuses %s", ([, piece, change]) => {
  expect(problemsOf(ciWith(change, piece))).not.toEqual([]);
});

test("a stories job that leaves a stories project out, or takes another project in, is refused", () => {
  const without = ciWith((_, job) => {
    const gate = job.steps?.at(-1);
    if (gate) gate.run = gate.run?.replace(" --project 'story spec'", "");
  }, "stories");
  const more = ciWith((_, job) => {
    const gate = job.steps?.at(-1);
    if (gate) gate.run = `${gate.run} --project 'node'`;
  }, "stories");
  expect(problemsOf(without).filter((problem) => problem.includes("stories job runs"))).not.toEqual(
    [],
  );
  expect(problemsOf(more).filter((problem) => problem.includes("stories job runs"))).not.toEqual(
    [],
  );
});

test("the stories jobs together run every engine once", () => {
  expect(storiesJobs.flatMap(({ engines }) => engines).toSorted()).toEqual(
    [...engineNames].toSorted(),
  );
});

test("a job of another engine's stories that runs the story spec, or names no engine, is refused", () => {
  const spec = ciWith((_, job) => {
    const gate = job.steps?.at(-1);
    if (gate) gate.run = `${gate.run} --project 'story spec'`;
  }, "stories-webkit");
  const everyEngine = ciWith((_, job) => {
    Reflect.deleteProperty(job.steps?.at(-1)?.env ?? {}, "OSECHI_ENGINES");
  }, "stories-webkit");
  expect(
    problemsOf(spec).filter((problem) => problem.includes("stories-webkit job runs")),
  ).not.toEqual([]);
  expect(problemsOf(everyEngine)).toEqual([
    expect.stringMatching(/stories-webkit job has env .*, not .*"OSECHI_ENGINES":"webkit"/),
  ]);
});

const webkitShardsBroken: [string, Change, RegExp][] = [
  [
    "a list of machines written by hand",
    (_, job) => {
      job.strategy = { "fail-fast": false, matrix: { shard: ["1/2", "2/2"] } };
    },
    /stories-webkit job has the matrix .*, not .*so its machines do not follow the story files/,
  ],
  [
    "a shard left out",
    (_, job) => {
      Object.assign(job.strategy ?? {}, {
        matrix: {
          shard: "${{ fromJSON(needs.webkit-story-shards.outputs.shards) }}",
          exclude: [{ shard: "1/8" }],
        },
      });
    },
    /stories-webkit job has the matrix .*exclude/,
  ],
  [
    "a run that ignores its shard",
    (_, job) => {
      const gate = job.steps?.at(-1);
      if (gate) gate.run = gate.run?.replace(/ --shard=.*$/, "");
    },
    /of the stories-webkit job/,
  ],
  [
    "shards of a job it does not wait for",
    (_, job) => {
      Reflect.deleteProperty(job, "needs");
    },
    /stories-webkit job has needs undefined, not "webkit-story-shards"/,
  ],
];

test.for(webkitShardsBroken)(
  "the verify jobs rule refuses a WebKit stories job with %s",
  ([, change, problem]) => {
    expect(problemsOf(ciWith(change, "stories-webkit"))).toEqual([expect.stringMatching(problem)]);
  },
);

test("the verify jobs rule refuses a job that gives no shards to the WebKit stories", () => {
  const noOutput = ciWith((_, job) => {
    Reflect.deleteProperty(job, "outputs");
  }, "webkit-story-shards");
  const noId = ciWith((_, __, gate) => {
    Reflect.deleteProperty(gate, "id");
  }, "webkit-story-shards");

  expect(problemsOf(noOutput)).toEqual([
    expect.stringMatching(/webkit-story-shards job has outputs undefined/),
  ]);
  expect(problemsOf(noId)).toEqual([expect.stringMatching(/has id undefined, not shards/)]);
});

const traceBroken: [string, Change][] = [
  [
    "keeps no trace",
    (_, job) => {
      job.steps?.pop();
    },
  ],
  [
    "leaves out the hidden folder that e2e writes",
    (_, job) => {
      Reflect.deleteProperty(job.steps?.at(-1)?.with ?? {}, "include-hidden-files");
    },
  ],
  [
    "uploads the logs of the servers too",
    (_, job) => {
      Object.assign(job.steps?.at(-1)?.with ?? {}, { path: ".e2e" });
    },
  ],
  [
    "gives the traces of two entries one name",
    (_, job) => {
      Object.assign(job.steps?.at(-1)?.with ?? {}, { name: "traces" });
    },
  ],
];

test.for(traceBroken)("the verify jobs rule refuses an e2e job that %s", ([, change]) => {
  expect(problemsOf(ciWith(change, "e2e"))).toContainEqual(
    expect.stringContaining("the e2e job's last step must keep the trace of a failed run"),
  );
});

const decisionBroken: [string, Change][] = [
  [
    "no step that decides",
    (_, job) => {
      job.steps = job.steps?.filter((step) => step.id !== "affected");
    },
  ],
  [
    "a decision that runs nothing",
    (_, job) => {
      const decision = job.steps?.find((step) => step.id === "affected");
      if (decision) decision.run = "echo run=false >> $GITHUB_OUTPUT";
    },
  ],
  [
    "a decision that is not given the base of the pull request",
    (_, job) => {
      const decision = job.steps?.find((step) => step.id === "affected");
      if (decision) Reflect.deleteProperty(decision, "env");
    },
  ],
  [
    "a decision that is not the step after the set-up",
    (_, job) => {
      const steps = job.steps ?? [];
      const index = steps.findIndex((step) => step.id === "affected");
      job.steps = [...steps.slice(0, index), ...steps.slice(index + 1), steps[index]];
    },
  ],
  [
    "a gate command that runs when the decision says run is false",
    (_, __, gate) => {
      gate.if = "${{ steps.affected.outputs.run != 'true' }}";
    },
  ],
  [
    "a gate command that runs whatever the decision says",
    (_, __, gate) => {
      Reflect.deleteProperty(gate, "if");
    },
  ],
  [
    "a build that runs whatever the decision says",
    (_, job) => {
      const build = job.steps?.find((step) => step.run === "vp run build:packages");
      if (build) Reflect.deleteProperty(build, "if");
    },
  ],
  [
    "a decision step that carries a condition of its own",
    (_, job) => {
      const decision = job.steps?.find((step) => step.id === "affected");
      if (decision) decision.if = false;
    },
  ],
];

test.for(decisionBroken)("the verify jobs rule refuses, in the stories job, %s", ([, change]) => {
  expect(problemsOf(ciWith(change, "stories"))).not.toEqual([]);
});

test("the stories job's problems number its steps by their place in the workflow, the decision among them", () => {
  const broken = ciWith((_, job) => {
    const install = job.steps?.find((step) => step.run?.includes("playwright install"));
    if (install) install.run = "vp exec playwright install";
  }, "stories");
  const [problem] = problemsOf(broken);

  expect(problem).toContain("step 4 of the stories job");
});

test("a job that is not the stories job and decides on its own is refused", () => {
  const decides = ciWith((_, job) => {
    const [checkout, setUp, ...rest] = job.steps ?? [];
    job.steps = [
      checkout,
      setUp,
      { id: "affected", run: "node scripts/story-spec-affected.ts" },
      ...rest,
    ];
  }, "test");
  expect(problemsOf(decides)).not.toEqual([]);
});

test("a test job that does not leave the stories to their job, or filters by project, is refused", () => {
  const unflagged = ciWith((_, job) => {
    const gate = job.steps?.at(-1);
    if (gate) Reflect.deleteProperty(gate.env ?? {}, "OSECHI_STORIES_ELSEWHERE");
  }, "test");
  const filtered = ciWith((_, job) => {
    const gate = job.steps?.at(-1);
    if (gate) gate.run = gate.run?.replace("vp test ", "vp test --project node ");
  }, "test");
  expect(problemsOf(unflagged)).not.toEqual([]);
  expect(problemsOf(filtered)).not.toEqual([]);
});

const decoys: [string, () => Record<string, Workflow>][] = [
  [
    "a decoy job named verify",
    () =>
      ciWith((workflow) => {
        workflow.jobs = { ...workflow.jobs, decoy: { ...decoyJob, name: verifyJob } };
      }),
  ],
  [
    "a job keyed verify in another workflow",
    () => ({
      ...ciWith(() => undefined),
      ".github/workflows/decoy.yml": {
        name: "Decoy",
        on: { pull_request: null },
        permissions: { contents: "read" },
        jobs: { verify: decoyJob },
      },
    }),
  ],
];

test.for(decoys)("the verify jobs rule refuses %s", ([, workflows]) => {
  expect(problemsOf(workflows())).not.toEqual([]);
});

test(
  "an e2e entry that installs an engine its target does not drive fails the engines clause and not the upload clause",
  { tags: ["rule:component-primitive-behaves"] },
  () => {
    const broken = ciWith((_, job) => {
      const matrix = (job.strategy as { matrix: { include: { engines: string }[] } }).matrix;
      matrix.include[0].engines = "chromium firefox";
    }, "e2e");
    expect(problemsOfClause(broken, "component-primitive-behaves")).not.toEqual([]);
    expect(problemsOfClause(broken, "pull-request-after-vp")).toEqual([]);
  },
);

test(
  "an e2e run that drops OSECHI_E2E_CHANGED_SINCE fails the affected-tests clause and not the engines clause",
  { tags: ["rule:e2e-run-affected-tests"] },
  () => {
    const broken = ciWith((_, job) => {
      const run = job.steps?.find((step) => step.run?.includes("matrix.script"));
      if (run?.env !== undefined) {
        delete (run.env as Record<string, unknown>).OSECHI_E2E_CHANGED_SINCE;
      }
    }, "e2e");
    expect(problemsOfClause(broken, "e2e-run-affected-tests")).not.toEqual([]);
    expect(problemsOfClause(broken, "component-primitive-behaves")).toEqual([]);
  },
);

const uploadBroken: [string, Change][] = [
  [
    "no upload of the static Storybook build",
    (_, job) => {
      job.steps = job.steps?.filter(
        (step) => step.uses?.startsWith("actions/upload-artifact") !== true,
      );
    },
  ],
  [
    "an upload that keeps the artifact for a fraction of a day",
    (_, job) => {
      const upload = job.steps?.find((step) => step.uses?.startsWith("actions/upload-artifact"));
      if (upload?.with !== undefined) upload.with["retention-days"] = 1.5;
    },
  ],
  [
    "an upload that continues on error",
    (_, job) => {
      const upload = job.steps?.find((step) => step.uses?.startsWith("actions/upload-artifact"));
      if (upload !== undefined) upload["continue-on-error"] = true;
    },
  ],
  [
    "an upload that only a pull request makes, which starts no storybook job",
    (_, job) => {
      const upload = job.steps?.find((step) => step.uses?.startsWith("actions/upload-artifact"));
      if (upload !== undefined) upload.if = "github.event_name == 'pull_request'";
    },
  ],
  [
    "an upload whose if calls always()",
    (_, job) => {
      const upload = job.steps?.find((step) => step.uses?.startsWith("actions/upload-artifact"));
      if (upload !== undefined) upload.if = "${{ always() }}";
    },
  ],
  [
    "an upload that ignores a missing build",
    (_, job) => {
      const upload = job.steps?.find((step) => step.uses?.startsWith("actions/upload-artifact"));
      if (upload?.with !== undefined) upload.with["if-no-files-found"] = "warn";
    },
  ],
  [
    "an upload that is not the last step",
    (_, job) => {
      job.steps = [...(job.steps ?? []), { run: "true" }];
    },
  ],
  [
    "a storybook job that does not build the static Storybook",
    (_, job) => {
      const build = job.steps?.find((step) => step.run?.includes("build-storybook"));
      if (build !== undefined) build.run = "true";
    },
  ],
];

test.for(uploadBroken)(
  "the storybook upload clause refuses %s",
  { tags: ["rule:pull-request-after-vp"] },
  ([, change]) => {
    const broken = ciWith(change, "storybook");
    expect(problemsOfClause(broken, "pull-request-after-vp")).not.toEqual([]);
    expect(problemsOfClause(broken, "component-primitive-behaves")).toEqual([]);
  },
);

test(
  "a verify job that does not need the storybook job fails the upload clause",
  { tags: ["rule:pull-request-after-vp"] },
  () => {
    const broken = ciWith((workflow) => {
      Object.assign(workflow.jobs?.[verifyJob] ?? {}, {
        needs: pieceNames.filter((name) => name !== "storybook"),
      });
    });
    expect(problemsOfClause(broken, "pull-request-after-vp")).not.toEqual([]);
  },
);
