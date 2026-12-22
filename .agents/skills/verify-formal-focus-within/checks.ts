import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.focusWithin;
const kernel = "packages/primitives/src/internal-focus-within-decisions.ts";
const primitive = "packages/primitives/src/create-focus-within.ts";
const differential = "tests/formal-differential.test.ts";
const page = "packages/primitives/tests/create-focus-within.browser.test.ts";
const replay =
  "the focus within model takes, from each state it reaches, the value and the callback that insideAfter in packages/primitives/src/internal-focus-within-decisions.ts gives for each move of focus and each look at the page";
const pageReplay =
  "every step the focus within model takes with focus inside at the start calls what the model says, before the code that moved focus returns, and gives the value it holds";

const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;
const pageRun = {
  run: { tool: "vitest", files: [page], testNamePattern: "model takes" },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page], testNamePattern: "model takes" },
  ],
  breaks: [
    {
      name: "focus that leaves for nothing is decided at once",
      why: "Focus that is back inside before the code that moved it returns never left the region.",
      edits: [
        {
          file: kernel,
          replace: '  if (signal === "leftForAnElement" || signal === "foundOutside") return false;',
          with: '  if (signal !== "foundInside") return false;',
        },
      ],
      steps: [kernelRun, pageRun],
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
      steps: [kernelRun, pageRun],
    },
    {
      name: "a removal is not watched",
      why: "An engine that sends no focusout for a removed element leaves the primitive to find it out.",
      edits: [
        {
          file: primitive,
          replace:
            '          observe("MutationObserver", root, { childList: true, subtree: true }, settleAfterLeaving),',
          with: '          observe("MutationObserver", root, { childList: true, subtree: true }, () => root),',
        },
      ],
      steps: [pageRun],
    },
    {
      name: "the model calls onBlur for focus that is back inside",
      why: "The model's rule that focus back before the wait ends calls nothing must fail when the second look ignores where focus is.",
      edits: [
        {
          file: model,
          replace: '  /\\ Become(IF focus = "inside" THEN inside ELSE FALSE)',
          with: "  /\\ Become(FALSE)",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              {
                file: model,
                saying: "Invariant onceSettledItIsWhatThePageSays is violated",
              },
            ],
          },
        },
        kernelRun,
      ],
    },
  ],
});
