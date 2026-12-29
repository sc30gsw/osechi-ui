import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/native-select/NativeSelect.tla.ts";
const kernel = "packages/core/src/native-select-states.ts";
const component = "packages/core/src/NativeSelect.tsx";
const page = "packages/core/tests/native-select-model.browser.test.tsx";
const pageReplay =
  "a NativeSelect takes every step of its model from every state: the option that shows, on the page and after it left, where it reads the app's value no more";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

const pageBreak = (name: string, why: string, replace: string, by: string) => ({
  name,
  why,
  edits: [{ file: component, replace, with: by }],
  steps: [
    {
      run: { tool: "vitest" as const, files: [page] },
      expect: { fail: [{ file: page, test: pageReplay }] },
    },
  ],
});

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts", page] },
  ],
  breaks: [
    {
      name: "a value that no option has shows a disabled option",
      why: "A value that no option has shows the first option that is enabled.",
      edits: [
        {
          file: kernel,
          replace: "options.findIndex((option) => !option.disabled)",
          with: "options.length - 1",
        },
      ],
      steps: [modelRun("aValueNoOptionHasShowsTheFirstEnabledOption")],
    },
    {
      name: "a dropped value blanks the select",
      why: "A dropped value leaves the last choice, because the select is then the user's.",
      edits: [{ file: kernel, replace: "if (held === undefined) return shown;", with: "if (held === undefined) return -1;" }],
      steps: [modelRun("aDroppedValueLeavesTheLastChoice")],
    },
    pageBreak(
      "a refused choice stays",
      "The select looks again after a choice, so one the app refuses is undone.",
      "        setTimeout(showNewest);\n",
      "",
    ),
    pageBreak(
      "a change inside an optgroup is not seen",
      "The select looks again after a change of any option, one inside an optgroup among them.",
      "  subtree: true,\n",
      "",
    ),
    pageBreak(
      "a select that left still looks",
      "The select stops looking when it leaves, so a look that was owed writes nothing.",
      "      return () => {\n        onPage = false;\n      };\n",
      "",
    ),
    {
      name: "the model's owed look never comes",
      why: "The model's rule that an owed look comes must fail when nothing makes the look happen.",
      edits: [{ file: model, replace: "/** @fair */\nexport const look", with: "export const look" }],
      steps: [modelRun("anOwedLookComes")],
    },
    {
      name: "the model's select still owes a look after it left",
      why: "The model's rule that a select that left owes nothing must fail when the look stays owed.",
      edits: [{ file: model, replace: '  page = "left";\n  owed = false;', with: '  page = "left";' }],
      steps: [modelRun("aSelectThatLeftOwesNothing")],
    },
    {
      name: "the model's refused choice owes no look",
      why: "The model's rule that a held value shows must fail when a choice owes no look.",
      edits: [
        {
          file: model,
          replace: "  owed = true;\n  if (isTaken)",
          with: "  owed = isTaken;\n  if (isTaken)",
        },
      ],
      steps: [modelRun("aHeldValueShowsAfterEverySettledStepButAReset")],
    },
  ],
});
