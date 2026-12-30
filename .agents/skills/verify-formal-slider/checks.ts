import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/slider/Slider.tla.ts";
const kernel = "packages/core/src/slider-states.ts";
const component = "packages/core/src/Slider.tsx";
const page = "packages/core/tests/slider-model.browser.test.tsx";
const replayOf = (held: string, state: string) =>
  `every step the slider model takes with the value held by ${held}, ${state} at the start, calls and shows what the model says`;

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = {
  run: { tool: "vitest", files: [page] },
  expect: { fail: [{ file: page, test: replayOf("takingApp", "enabled") }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    {
      tool: "vitest",
      files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"],
    },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "a release after the slider is switched off ends the drag with a value",
      why: "A slider that is switched off in the middle of a drag must call nothing.",
      edits: [
        {
          file: kernel,
          replace: '    return isOff || typeof drag === "string"',
          with: '    return typeof drag === "string"',
        },
      ],
      steps: [modelRun("Invariant anOffSliderCallsNothing is violated")],
    },
    {
      name: "a key during a drag leaves what the release ends with",
      why: "The release must end with the last value asked for, whether the pointer or a key asked.",
      edits: [
        {
          file: kernel,
          replace: '{ drag: drag === "resting" ? drag : signal.to,',
          with: "{ drag,",
        },
      ],
      steps: [modelRun("Invariant aDragHoldsTheLastValueAskedFor is violated")],
    },
    {
      name: "the component never tells the end",
      why: "An app that saves a value at the end of a drag must hear of it.",
      edits: [
        {
          file: component,
          replace: "    if (end !== undefined) props.onChangeEnd?.(end);\n",
          with: "",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "the component does not tell the kernel of a release",
      why: "A drag that is never released ends with no value.",
      edits: [
        {
          file: component,
          replace: '      onScrubEnd: () => take({ name: "release" }),\n',
          with: "",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "the model has a release that ends nothing",
      why: "The model's rule that a release ends what was asked for must fail when a release calls nothing.",
      edits: [
        {
          file: model,
          replace: '  take({ name: "release" });',
          with: '  drag = "resting";\n  changed = "none";\n  ended = "none";',
        },
      ],
      steps: [modelRun("Action property aReleaseEndsWhatWasAskedFor is violated")],
    },
  ],
});
