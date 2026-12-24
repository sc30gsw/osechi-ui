import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.nativeSelect;
const kernel = "packages/core/src/native-select-states.ts";
const component = "packages/core/src/NativeSelect.tsx";
const differential = "tests/formal-native-select-differential.test.ts";
const page = "packages/core/tests/native-select-model.browser.test.tsx";
const replay =
  "the native select model takes, from each state it reaches, the steps that the kernel in packages/core/src/native-select-states.ts gives for a value, a choice, a change of the options, a reset, a look and leaving";
const pageReplay =
  "a NativeSelect takes every step of its model from every state: the option that shows, on the page and after it left, where it reads the app's value no more";

const modelBreak = (name: string, why: string, replace: string, by: string, rule: string) => ({
  name,
  why,
  edits: [{ file: model, replace, with: by }],
  steps: [
    { run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying: rule }] } },
  ],
});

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
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts", page] },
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
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
    pageBreak(
      "a refused choice stays",
      "The select looks again after a choice, so one the app refuses is undone.",
      "        queueMicrotask(showHeld);\n",
      "",
    ),
    pageBreak(
      "a change inside an optgroup is not seen",
      "The select looks again after a change of any option, one inside an optgroup among them.",
      "  subtree: true,\n",
      "",
    ),
    pageBreak(
      "a select that left still holds its value",
      "The select forgets the value when it leaves, so a look that was owed writes nothing.",
      "      return () => {\n        shown = undefined;\n      };\n",
      "",
    ),
    modelBreak(
      "the model's refused choice owes no look",
      "The model's rule that a held value shows must fail when a choice owes no look.",
      "  /\\ shows' = PlaceOf(text, options)\n  /\\ owed' = TRUE",
      "  /\\ shows' = PlaceOf(text, options)\n  /\\ owed' = FALSE",
      "Action property aHeldValueShowsAfterEverySettledStepButAReset is violated",
    ),
    modelBreak(
      "the model's dropped value blanks the select",
      "The model's rule that a dropped value leaves the last choice must fail when it blanks the select.",
      'IF held = "none" THEN now',
      'IF held = "none" THEN 0',
      "Action property aDroppedValueLeavesTheLastChoice is violated",
    ),
    modelBreak(
      "the model's select still owes a look after it left",
      "The model's rule that a select that left owes nothing must fail when the look stays owed.",
      "  /\\ page' = \"left\"\n  /\\ owed' = FALSE\n  /\\ UNCHANGED <<value, options, shows>>",
      "  /\\ page' = \"left\"\n  /\\ UNCHANGED <<value, options, shows, owed>>",
      "Invariant aSelectThatLeftOwesNothing is violated",
    ),
  ],
});
