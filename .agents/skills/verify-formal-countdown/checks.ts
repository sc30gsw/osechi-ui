import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.countdown;
const kernel = "packages/primitives/src/internal-countdown-decisions.ts";
const primitive = "packages/primitives/src/create-countdown.ts";
const differential = "tests/formal-countdown-differential.test.ts";
const page = "packages/primitives/tests/create-countdown.browser.test.ts";
const replay =
  "the countdown model takes, from each state it reaches, the steps that the kernel in packages/primitives/src/internal-countdown-decisions.ts gives for a mount, a tick on time or late, a start, a stop, a reset and a change of targetDate, countStart or interval";
const pageReplay =
  "every step the countdown model takes gives the count, the callbacks and the next tick it says, on a clock moved by hand";

const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;
const pageRun = {
  run: { tool: "vitest", files: [page], testNamePattern: "model takes", seed: 517300921 },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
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
      steps: [kernelRun, pageRun],
    },
    {
      name: "a start with no time left completes each time",
      why: "onComplete runs once until the countdown has run again.",
      edits: [
        {
          file: primitive,
          replace: "    if (value.completed && !before.completed) tell(() => options.onComplete?.());",
          with: "    if (value.completed) tell(() => options.onComplete?.());",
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
      steps: [kernelRun, pageRun],
    },
    {
      name: "the model completes again with no run between",
      why: "The model's rule that it completes once at 0 must fail when every step at 0 calls onComplete.",
      edits: [
        {
          file: model,
          replace: "  LET completes == completed' /\\ ~completed",
          with: "  LET completes == completed'",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: { fail: [{ file: model, saying: "itCompletesOnceAtZero" }] },
        },
        kernelRun,
      ],
    },
  ],
});
