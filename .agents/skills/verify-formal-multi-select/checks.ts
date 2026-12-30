import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/multi-select/MultiSelect.tla.ts";
const kernel = "packages/core/src/multi-select-states.ts";
const component = "packages/core/src/MultiSelect.tsx";
const page = "packages/core/tests/multi-select-model.browser.test.tsx";

const replayWith = (settings: string) =>
  `a MultiSelect takes every step of its model with ${settings}: its pills, what it sends, shows and tells, and whether it is open`;
const taking = replayWith(
  "maxValues 2, clearSearchOnChange true, readOnly false and an app that takes each choice",
);

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

const pageRun = (test: string) =>
  ({
    run: { tool: "vitest", files: [page] },
    expect: { fail: [{ file: page, test }] },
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
      name: "one value over maxValues is added",
      why: "maxValues is the most values that the user can choose.",
      edits: [
        {
          file: kernel,
          replace: "held.length >= most)",
          with: "held.length > most)",
        },
      ],
      steps: [modelRun("aPressTakesTheValueOutOrAddsItWhileThereIsRoom")],
    },
    {
      name: "Backspace takes out a value whose option is disabled",
      why: "The user cannot choose that option again, so its value stays.",
      edits: [
        {
          file: kernel,
          replace: "held.findLastIndex((each) => !isKept(each))",
          with: "held.findLastIndex((each) => isKept(each) || !isKept(each))",
        },
      ],
      steps: [modelRun("backspaceTakesTheLastEnabledValue")],
    },
    {
      name: "a pill dropped after another lands one place too far",
      why: "The pill that moves leaves its own place, which shifts the ones after it.",
      edits: [{ file: kernel, replace: "gap > from ? gap - 1 : gap", with: "gap" }],
      steps: [modelRun("aDroppedPillLandsBesideTheOther")],
    },
    {
      name: "a choice leaves the text in the field",
      why: "The text found the option that is now chosen, so clearSearchOnChange empties it.",
      edits: [
        {
          file: component,
          replace: '    if (props.clearSearchOnChange) store.setSearch("");\n',
          with: "",
        },
      ],
      steps: [pageRun(taking)],
    },
  ],
});
