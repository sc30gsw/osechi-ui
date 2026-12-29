import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/focus-within/FocusWithin.tla.ts";
const kernel = "packages/primitives/src/internal-focus-within-decisions.ts";
const primitive = "packages/primitives/src/create-focus-within.ts";
const page = "packages/primitives/tests/create-focus-within.browser.test.ts";
const pageReplay =
  "every step the focus within model takes with focus inside at the start, and the second look it leaves waiting, calls what the model says and gives the value it holds";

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
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page], testNamePattern: "model takes" },
  ],
  breaks: [
    {
      name: "focus that leaves for nothing is decided at once",
      why: "Focus that is back inside before the code that moved it returns never left the region.",
      edits: [
        {
          file: primitive,
          replace: "        queueMicrotask(settleAfterLeaving);",
          with: "        settleAfterLeaving();",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "the second look does not end the focus",
      why: "Focus on nothing is not inside, so the value turns false once the page is read again.",
      edits: [
        {
          file: kernel,
          replace: '  if (signal === "leftForAnElement" || signal === "foundOutside") return false;',
          with: '  if (signal === "leftForAnElement") return false;',
        },
      ],
      steps: [modelRun("onceSettledItIsWhatThePageSays")],
    },
    {
      name: "a removal is not watched",
      why: "An engine that sends no focusout for a removed element leaves the primitive to find it out.",
      edits: [
        {
          file: primitive,
          replace: "watchTreesAround(element, settleAfterLeaving)",
          with: "watchTreesAround(element, () => undefined)",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "the second look ends focus that is back inside",
      why: "Focus that came back before the second look never left the region.",
      edits: [
        {
          file: kernel,
          replace: '  return inside;',
          with: '  return false;',
        },
      ],
      steps: [modelRun("onceSettledItIsWhatThePageSays")],
    },
  ],
});
