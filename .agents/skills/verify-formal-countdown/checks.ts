import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/countdown/Countdown.tla.ts";
const kernel = "packages/primitives/src/internal-countdown-decisions.ts";
const primitive = "packages/primitives/src/create-countdown.ts";
const page = "packages/primitives/tests/create-countdown.browser.test.ts";
const pageReplay =
  "every step the countdown model takes gives the count, the callbacks and the next tick it says, on a clock moved by hand";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = {
  run: { tool: "vitest", files: [page], testNamePattern: "model takes", seed: 517300921 },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page], testNamePattern: "model takes", seed: 517300921 },
  ],
  breaks: [
    {
      name: "a late tick gives the exact time left",
      why: "A tick is rounded to the nearest interval, so a timer that fires a little late still shows a whole count.",
      edits: [
        {
          file: kernel,
          replace:
            "  const nearestLine = run.origin + Math.round((now - run.origin) / interval) * interval;",
          with: "  const nearestLine = interval > 0 ? now : run.origin;",
        },
      ],
      steps: [modelRun("aTickShowsTheTimeLeftFromALine"), pageRun],
    },
    {
      name: "a start with no time left completes each time",
      why: "onComplete runs once until the countdown has run again.",
      edits: [
        {
          file: primitive,
          replace: "    if (value.completed && !before.completed && ",
          with: "    if (value.completed && ",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "a new interval keeps the tick that was planned",
      why: "A running countdown plans its next tick again when its interval changes.",
      edits: [
        {
          file: kernel,
          replace: "    if (settings.interval === before.interval) return countdown;",
          with: "    if (settings.interval > 0) return countdown;",
        },
      ],
      steps: [modelRun("aNewIntervalPlansTheNextTickAgain"), pageRun],
    },
    {
      name: "a stop at zero forgets that it completed",
      why: "A countdown that is stopped after its end must not call onComplete again.",
      edits: [
        {
          file: kernel,
          replace: "  return { count, completed: countdown.completed, run: undefined };",
          with: "  return { count, completed: false, run: undefined };",
        },
      ],
      steps: [modelRun("itCompletesAgainOnlyOnceItHasRun")],
    },
  ],
});
