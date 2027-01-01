import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/segmented-control/SegmentedControl.tla.ts";
const kernel = "packages/core/src/segmented-control-states.ts";
const component = "packages/core/src/create-segmented-control.ts";
const page = "packages/core/tests/segmented-control-model.browser.test.tsx";
const replayOf = (owner: string) =>
  `every step the segmented control model takes with the value held by ${owner}, none disabled and readOnly off at the start asks for and shows what the model says`;

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = (owner: string) =>
  ({
    run: { tool: "vitest", files: [page] },
    expect: { fail: [{ file: page, test: replayOf(owner) }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "a control that can only be read asks for the pressed segment",
      why: "readOnly promises that the user cannot change the value.",
      edits: [
        {
          file: kernel,
          replace: "return signal.readOnly ? {} : { held: signal.to, asked: signal.to };",
          with: "return { held: signal.to, asked: signal.to };",
        },
      ],
      steps: [modelRun("aPressAsksForItsSegmentUnlessReadOnly")],
    },
    {
      name: "a reset keeps the segment there is",
      why: "The reset of a form must bring its fields back to the start.",
      edits: [
        {
          file: kernel,
          replace: "return signal.controlled ? {} : { held: signal.first };",
          with: "return {};",
        },
      ],
      steps: [modelRun("aResetBringsBackTheFirstValueUnlessTheAppHoldsIt")],
    },
    {
      name: "a refused segment stays checked",
      why: "The browser checks the pressed radio by itself, so a form would send a value that the app refused.",
      edits: [
        {
          file: component,
          replace: "    setTimeout(showTheValueAgain);\n",
          with: "",
        },
      ],
      steps: [pageRun("refusingApp")],
    },
    {
      name: "the component does not hear of the reset",
      why: "The browser resets the radios by itself, so the mark would stay on another segment than the checked one.",
      edits: [
        {
          file: component,
          replace: '() => take({ name: "reset", first: untrack(first), controlled: untrack(controlled) }),',
          with: "() => undefined,",
        },
      ],
      steps: [pageRun("control")],
    },
  ],
});
