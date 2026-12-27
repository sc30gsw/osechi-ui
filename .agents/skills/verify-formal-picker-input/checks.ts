import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.pickerInput;
const kernel = "packages/dates/src/internal-picker-input-states.ts";
const differential = "tests/formal-picker-input-differential.test.ts";
const replay =
  "the picker input model takes, from each state it reaches, the steps that the kernel in packages/dates/src/internal-picker-input-states.ts gives for an opening, a choice, a submit, a clear, a dismissal and a close";

const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
  ],
  breaks: [
    {
      name: "a choice is asked for before the submit button is pressed",
      why: "With a submit button a choice waits as a draft.",
      edits: [
        {
          file: kernel,
          replace: "rules.isDrafting ? { draft: event.dates } : chosen(event.dates, rules)",
          with: "chosen(event.dates, rules)",
        },
      ],
      steps: [kernelRun],
    },
    {
      name: "the first of several dates closes the dropdown",
      why: "closeOnChange never closes a dropdown that takes several dates.",
      edits: [
        {
          file: kernel,
          replace: '  return dates.type === "default";',
          with: "  return true;",
        },
      ],
      steps: [kernelRun],
    },
    {
      name: "the submit button takes half a range",
      why: "A range with no end is no value to submit.",
      edits: [
        {
          file: kernel,
          replace: "      if (pickedStart(state.draft) !== null) return {};\n",
          with: "",
        },
      ],
      steps: [kernelRun],
    },
    {
      name: "the model writes the value the app holds",
      why: "The model's rule that a value the app holds changes only from outside must fail when a choice writes it.",
      edits: [
        {
          file: model,
          replace: "Taken(dates) == IF valueHeld THEN value ELSE dates",
          with: "Taken(dates) == dates",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              {
                file: model,
                saying: "Action property aHeldValueChangesOnlyFromOutside is violated",
              },
            ],
          },
        },
        kernelRun,
      ],
    },
  ],
});
