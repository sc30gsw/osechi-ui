import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.delayedHover;
const kernel = "packages/core/src/delayed-hover-states.ts";
const hook = "packages/core/src/create-delayed-hover.ts";
const differential = "tests/formal-delayed-hover-differential.test.ts";
const page = "packages/core/tests/delayed-hover-model.browser.test.tsx";
const leaving = "packages/core/tests/delayed-hover-leaves.browser.test.tsx";
const replay =
  "the delayed hover model takes, from each state it reaches, the steps that the kernel in packages/core/src/delayed-hover-states.ts gives for an open, a close, the end of a delay, a changed delay and an owner that leaves";
const pageReplay =
  "every step the delayed hover model takes with openDelay true and closeDelay true at the start calls what the model says, and leaves a timer only while a call waits";
const targetLeaves =
  "a focused target whose delays leave the page with it calls nothing and reports no error, then or later";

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
    { tool: "vitest", files: [page, leaving] },
  ],
  breaks: [
    {
      name: "a delay of 0 waits",
      why: "With no delay, or with 0, the call runs before the handler returns.",
      edits: [
        {
          file: kernel,
          replace: "  return delay === undefined || delay === 0",
          with: "  return delay === undefined",
        },
      ],
      steps: [kernelRun, pageRun],
    },
    {
      name: "a call leaves the timer of the one before it",
      why: "A pointer that leaves before openDelay ends must open nothing.",
      edits: [
        {
          file: hook,
          replace: "    clearTimeout(waiting.timer);\n    const",
          with: "    const",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "a disposed owner leaves its timer",
      why: "Nothing may run once the component has left the page.",
      edits: [
        {
          file: hook,
          replace: "    owner.live = false;\n    clearTimeout(waiting.timer);",
          with: "    owner.live = false;",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "a call runs once the owner is gone",
      why: "A focused target that the page removes sends its blur after the component's cleanup, and close must not run then.",
      edits: [{ file: hook, replace: "    if (!owner.live) return;\n", with: "" }],
      steps: [pageRun],
    },
    {
      name: "a delay is read before the owner is asked for",
      why: "A delay can come from the part of the page that leaves, and reading it then throws.",
      edits: [
        {
          file: hook,
          replace: "    if (!owner.live) return;\n    const delay = untrack(delayNow);\n",
          with: "    const delay = untrack(delayNow);\n    if (!owner.live) return;\n",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [leaving] },
          expect: { fail: [{ file: leaving, test: targetLeaves }] },
        },
      ],
    },
    {
      name: "the model has an end of a delay that calls nothing",
      why: "The model's rule that the last one asked for has run once nothing waits must fail when a delay ends with no call.",
      edits: [
        {
          file: model,
          replace: "  /\\ Call(waiting)",
          with: "  /\\ called' = None\n  /\\ told' = told",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              {
                file: model,
                saying: "Invariant onceNothingWaitsTheLastAskedHasRun is violated",
              },
            ],
          },
        },
        kernelRun,
      ],
    },
  ],
});
