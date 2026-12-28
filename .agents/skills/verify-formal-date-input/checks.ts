import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.dateInput;
const kernel = "packages/dates/src/internal-date-input-states.ts";
const differential = "tests/formal-date-input-differential.test.ts";
const replay =
  "the date input model takes, from each state it reaches, the steps that the kernel in packages/dates/src/internal-date-input-states.ts gives for an opening, a text, a choice, a clear, a blur, a dismissal and a value from elsewhere";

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
      name: "an emptied text clears an input that cannot be empty",
      why: "Only a clearable input, or one that allows deselection, asks for no date.",
      edits: [
        {
          file: kernel,
          replace: 'rules.canEmpty && text.trim() === ""',
          with: 'text.trim() === ""',
        },
      ],
      steps: [kernelRun],
    },
    {
      name: "leaving the input keeps the text with fixOnBlur",
      why: "With fixOnBlur the input shows its value again when the person leaves it.",
      edits: [
        {
          file: kernel,
          replace: "return rules.fixOnBlur ? { opened: false, typed: null } : { opened: false };",
          with: "return { opened: false };",
        },
      ],
      steps: [kernelRun],
    },
    {
      name: "the model writes the value the app holds",
      why: "The model's rule that a value the app holds changes only from outside must fail when a text writes it.",
      edits: [
        {
          file: model,
          replace: "Taken(date) == IF valueHeld THEN value ELSE date",
          with: "Taken(date) == date",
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
