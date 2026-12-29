import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/cascader/Cascader.tla.ts";
const kernel = "packages/core/src/cascader-states.ts";
const store = "packages/core/src/create-cascader.ts";
const page = "packages/core/tests/cascader-model.browser.test.tsx";
const taking =
  "a Cascader takes every step of its model with changeOnSelect false, allowDeselect true and an app that takes each choice: its columns, its current option and the path it sends";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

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
      name: "an option with a next column is chosen",
      why: "Without changeOnSelect a choice needs an option without a next column.",
      edits: [
        {
          file: kernel,
          replace: "submits: isLeaf || changeOnSelect,",
          with: "submits: true,",
        },
      ],
      steps: [modelRun("onlyAnOptionWithoutANextColumnIsChosenUnlessAsked")],
    },
    {
      name: "the next column starts at its first option, disabled or not",
      why: "No step stops on a disabled option.",
      edits: [
        {
          file: kernel,
          replace: "    return current === undefined || current.disabled ? path : pathInto(current);",
          with: "    return current === undefined ? path : pathOf(current.children.at(-2) ?? current);",
        },
      ],
      steps: [modelRun("noStepStopsOnADisabledOption")],
    },
    {
      name: "the dropdown opens where it was left",
      why: "A dropdown opened again starts from the value.",
      edits: [
        {
          file: store,
          replace: "      steps.keep({ byKeys });\n",
          with: "      steps.keep({ ...steps.now(), byKeys });\n",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [page] },
          expect: { fail: [{ file: page, test: taking }] },
        },
      ],
    },
  ],
});
