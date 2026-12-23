import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.clickOutside;
const kernel = "packages/primitives/src/internal-press-decisions.ts";
const primitive = "packages/primitives/src/create-click-outside.ts";
const differential = "tests/formal-differential.test.ts";
const page = "packages/primitives/tests/create-click-outside.browser.test.ts";
const replay =
  "the click outside model takes, from each state it reaches, the starts and the calls that startsAfter and startedOutside in packages/primitives/src/internal-press-decisions.ts give for each event of each pointer";
const pageReplay =
  "every step the click outside model takes, and each pointer's next pointerup outside after it, calls the handler exactly when the model says, once, with the pointer that ended";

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
    {
      tool: "vitest",
      files: [
        differential,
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
      steps: [kernelRun, pageRun],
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
      steps: [kernelRun, pageRun],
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
      steps: [kernelRun, pageRun],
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
      name: "the model lets a press from inside call the handler",
      why: "The model's rule that only a press that started outside calls the handler must fail when another does.",
      edits: [
        {
          file: model,
          replace: 'upOutside_first == End("first", start["first"] = "outside") /\\ TRUE',
          with: 'upOutside_first == End("first", start["first"] # "none") /\\ TRUE',
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              {
                file: model,
                saying: "Action property onlyAPressThatStartedOutsideCalls is violated",
              },
            ],
          },
        },
        kernelRun,
      ],
    },
    {
      name: "the model's end of one pointer ends the other's press",
      why: "The model's rule that no pointer moves another must fail when one end clears both.",
      edits: [
        {
          file: model,
          replace: '  /\\ start\' = [start EXCEPT ![pointer] = "none"]',
          with: '  /\\ start\' = [other \\in Pointers |-> "none"]',
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Action property aPointerNeverMovesAnother is violated" }],
          },
        },
      ],
    },
  ],
});
