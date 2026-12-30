import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/click-outside/ClickOutside.tla.ts";
const kernel = "packages/primitives/src/internal-press-decisions.ts";
const primitive = "packages/primitives/src/create-click-outside.ts";
const page = "packages/primitives/tests/create-click-outside.browser.test.ts";
const pageReplay =
  "every step the click outside model takes, and each pointer's next pointerup outside after it, calls the handler exactly when the model says, once, with the pointer that ended";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = {
  run: { tool: "vitest", files: [page], testNamePattern: "model takes" },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    {
      tool: "vitest",
      files: [
        "tests/formal-typescript-models.test.ts",
        "tests/formal-kernels.test.ts",
        "packages/primitives/tests/internal-press-decisions.test.ts",
      ],
    },
    { tool: "vitest", files: [page], testNamePattern: "model takes" },
  ],
  breaks: [
    {
      name: "an end keeps the start of its press",
      why: "A press that ended leaves nothing behind, so a later end of the same pointer calls nothing.",
      edits: [
        {
          file: kernel,
          replace: '  else if (signal.type === "end") next.delete(signal.pointer);',
          with: '  else if (signal.type === "end") return next;',
        },
      ],
      steps: [modelRun("aPressStartsWhereItWentDown")],
    },
    {
      name: "a press inside a closed shadow root counts as outside",
      why: "The page sees such a press on the host, so only the inside node's own listener tells that it started inside.",
      edits: [
        {
          file: kernel,
          replace: "{ ...start, outside: false }",
          with: "{ ...start, outside: true }",
        },
      ],
      steps: [modelRun("aPressStartsWhereItWentDown")],
    },
    {
      name: "a press on an element that left the page counts",
      why: "An element removed in the middle of its press is never outside.",
      edits: [
        {
          file: kernel,
          replace: "  return start !== undefined && start.outside && isOnPage(start.target);",
          with: "  return start !== undefined && start.outside;",
        },
      ],
      steps: [modelRun("onlyAPressThatStartedOutsideAndEndsThereCalls")],
    },
    {
      name: "a cancelled press is kept",
      why: "A touch that scrolls ends in pointercancel, and the next pointerup of that pointer belongs to no press.",
      edits: [
        {
          file: primitive,
          replace: "    watchEvents(page, [press.cancel], (event) => {",
          with: "    watchEvents(page, [], (event: PointerEvent) => {",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "a press from inside calls the handler",
      why: "A press that started inside the region stays its own, wherever it ends.",
      edits: [
        {
          file: kernel,
          replace: 'start !== undefined && start.outside && isOnPage(start.target)',
          with: 'start !== undefined && isOnPage(start.target)',
        },
      ],
      steps: [modelRun("onlyAPressThatStartedOutsideAndEndsThereCalls")],
    },
    {
      name: "the end of one pointer ends the other's press",
      why: "Each pointer is followed on its own, so a second finger that lifts leaves the first one pressing.",
      edits: [
        {
          file: kernel,
          replace: 'next.delete(signal.pointer)',
          with: 'next.clear()',
        },
      ],
      steps: [modelRun("aPointerNeverMovesAnother")],
    },
  ],
});
