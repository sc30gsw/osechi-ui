import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/undo-button/UndoButton.tla.ts";
const kernel = "packages/animated/src/internal-undo-decisions.ts";
const primitive = "packages/animated/src/internal-undo.ts";
const component = "packages/animated/src/UndoButton.tsx";
const replay = "packages/animated/tests/undo-button-model.browser.test.tsx";
const settings = "packages/animated/tests/undo-button.browser.test.tsx";
const everyStep =
  "with once false and an end true a button takes every step of the undo model: what it shows, whether its time runs and the calls it makes are the model's";

const kernelBreak = (name: string, why: string, replace: string, by: string, rule: string) => ({
  name,
  why,
  edits: [{ file: kernel, replace, with: by }],
  steps: [
    { run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying: rule }] } },
  ],
});

const pageBreak = (name: string, why: string, file: string, replace: string, by: string) => ({
  name,
  why,
  edits: [{ file, replace, with: by }],
  steps: [
    {
      run: { tool: "vitest" as const, files: [replay] },
      expect: { fail: [{ file: replay, test: everyStep }] },
    },
  ],
});

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [replay, settings] },
  ],
  breaks: [
    kernelBreak(
      "a double click takes its own action back",
      "A press that comes just after another changes nothing.",
      "given.isTooSoon || ",
      "",
      "aPressTooSoonOrSpentChangesNothing",
    ),
    kernelBreak(
      "the pointer that pressed holds the time",
      "The press leaves the pointer on the button, and the time runs all the same.",
      "return { phase, holds: { pointer: false, focus: false,",
      "return { phase, holds: { pointer: state.holds.pointer, focus: false,",
      "theTimeRunsUnlessTheUserIsBackOrThePageIsHidden",
    ),
    kernelBreak(
      "the end of the time says nothing",
      "An app that puts off the real work does it in onSettle.",
      ', call: "onSettle" }',
      " }",
      "noActIsLeftWithoutAnAnswer",
    ),
    kernelBreak(
      "a hidden page lets the time run",
      "A user who looks at another tab cannot press the undo.",
      'state.phase === "undoable" && !Object.values(state.holds).includes(true)',
      'state.phase === "undoable" && !state.holds.pointer && !state.holds.focus',
      "theTimeRunsUnlessTheUserIsBackOrThePageIsHidden",
    ),
    kernelBreak(
      "a button of one use acts again",
      "With once the button stays settled.",
      'state.phase === "settled" && !once',
      'state.phase === "settled"',
      "onlyOnceKeepsTheButtonSettled",
    ),
    pageBreak(
      "a button that leaves the page drops its action",
      "A user who goes to another view has not taken the action back.",
      primitive,
      "    if (call !== undefined) options.call(call);\n  });",
      "  });",
    ),
    pageBreak(
      "the page that hides is not heard",
      "The countdown must stop once the page is hidden.",
      primitive,
      'createWindowEvent("visibilitychange"',
      'createWindowEvent("pagehide"',
    ),
    pageBreak(
      "the pointer that comes back is not heard",
      "A user who reaches for the undo must not lose it on the way.",
      component,
      'undo.hold("pointer", true)',
      'undo.hold("pointer", false)',
    ),
  ],
});
