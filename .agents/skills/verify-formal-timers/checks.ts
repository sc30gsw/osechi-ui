import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/timers/Timers.tla.ts";
const kernel = "packages/primitives/src/internal-timer-decisions.ts";
const page = "packages/primitives/tests/internal-timer.browser.test.ts";
const pageReplay =
  "every step the timers model takes leaves the primitive waiting as long as the model says, with its value and its call";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = {
  run: { tool: "vitest", files: [page] },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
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
      steps: [modelRun("aChangedDelayStartsWhatFollowsItAgain"), pageRun],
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
      name: "a timer outlives its owner",
      why: "A callback that runs after its owner is gone reaches a component that is gone.",
      edits: [
        {
          file: "packages/primitives/src/internal-timer.ts",
          replace: "  onCleanup(cancel);",
          with: "  onCleanup(() => undefined);",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "an act of an idle user starts no wait",
      why: "A user who acts and then stops must turn idle again.",
      edits: [
        {
          file: kernel,
          replace: '    case "restart":\n      return "schedule";',
          with: '    case "restart":\n      return running ? "schedule" : "none";',
        },
      ],
      steps: [modelRun("anActionStartsTheWaitAgain")],
    },
  ],
});
