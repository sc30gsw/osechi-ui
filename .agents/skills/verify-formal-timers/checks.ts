import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.timers;
const kernel = "packages/primitives/src/internal-timer-decisions.ts";
const differential = "tests/formal-timers-differential.test.ts";
const page = "packages/primitives/tests/internal-timer.browser.test.ts";
const replay =
  "the timers model takes, from each state it reaches, the wait that timerWork in packages/primitives/src/internal-timer-decisions.ts gives for each command, each change of the delay and each activity";
const pageReplay =
  "every step the timers model takes leaves the primitive waiting as long as the model says, with its value and its call";

const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;
const pageRun = {
  run: { tool: "vitest", files: [page] },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "a changed delay starts a stopped interval",
      why: "An interval the user stopped must stay stopped when its length changes.",
      edits: [
        {
          file: kernel,
          replace: '    case "retime":\n      return running ? "schedule" : "none";',
          with: '    case "retime":\n      return "schedule";',
        },
      ],
      steps: [kernelRun, pageRun],
    },
    {
      name: "a timeout that ran still counts as waiting",
      why: "The timeout has ended when its callback runs, so the callback can start the next one.",
      edits: [
        {
          file: "packages/primitives/src/internal-timer.ts",
          replace: "      scheduled.cancel = undefined;\n      run(...args);",
          with: "      run(...args);\n      scheduled.cancel = undefined;",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "a disposed timeout still calls",
      why: "A callback that runs after its owner is gone reaches a component that is gone.",
      edits: [
        {
          file: "packages/primitives/src/create-timeout.ts",
          replace: "  onCleanup(stop);",
          with: "  onCleanup(() => undefined);",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "the model forgets that a user who acts is waited for",
      why: "A user who is not idle must turn idle in the end, so the model's rule must fail when an act leaves nothing waiting.",
      edits: [
        {
          file: model,
          replace: "  /\\ left' = IF gone THEN 0 ELSE delay",
          with: "  /\\ left' = 0",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              { file: model, saying: "Invariant aUserWhoIsActiveIsWaitedFor is violated" },
            ],
          },
        },
        kernelRun,
      ],
    },
  ],
});
