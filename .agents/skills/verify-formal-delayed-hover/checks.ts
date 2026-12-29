import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/delayed-hover/DelayedHover.tla.ts";
const kernel = "packages/core/src/delayed-hover-states.ts";
const hook = "packages/core/src/create-delayed-hover.ts";
const page = "packages/core/tests/delayed-hover-model.browser.test.tsx";
const leaving = "packages/core/tests/delayed-hover-leaves.browser.test.tsx";
const pageReplay =
  "every step the delayed hover model takes with openDelay true and closeDelay true at the start calls what the model says, and leaves a timer only while a call waits";
const targetLeaves =
  "a focused target whose delays leave the page with it calls nothing and reports no error, then or later";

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
      steps: [modelRun("Action property aWaitStartsOnlyWithADelay is violated")],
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
      name: "clearTimeouts leaves the call that waits",
      why: "A menu that an item closes must not open again when the delay ends.",
      edits: [
        {
          file: hook,
          replace: "  const clearTimeouts = () => clearTimeout(waiting.timer);",
          with: "  const clearTimeouts = () => {};",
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
          replace: "    owner.live = false;\n    clearTimeouts();",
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
          replace:
            "    if (!owner.live) return;\n    clearTimeout(waiting.timer);\n    const delay = untrack(delayNow);\n",
          with: "    clearTimeout(waiting.timer);\n    const delay = untrack(delayNow);\n    if (!owner.live) return;\n",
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
          replace: "  called = waiting;\n  told = waiting;",
          with: '  called = "none";',
        },
      ],
      steps: [
        modelRun("Invariant onceNothingWaitsTheLastAskedHasRun is violated"),
      ],
    },
  ],
});
