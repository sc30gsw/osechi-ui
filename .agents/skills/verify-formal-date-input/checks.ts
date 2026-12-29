import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/date-input/DateInput.tla.ts";
const kernel = "packages/dates/src/internal-date-input-states.ts";
const differential = "tests/formal-date-input-differential.test.ts";
const replay =
  "the date input model takes, from each state it reaches, the steps that the kernel in packages/dates/src/internal-date-input-states.ts gives for an opening, a text, a choice, a clear, a blur, a dismissal and a value from elsewhere";

const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;

const refused = (broken: {
  readonly name: string;
  readonly why: string;
  readonly replace: string;
  readonly with: string;
  readonly saying: string;
}) =>
  ({
    name: broken.name,
    why: broken.why,
    edits: [{ file: model, replace: broken.replace, with: broken.with }],
    steps: [
      { run: { tool: "tlc", model }, expect: { fail: [{ file: model, saying: broken.saying }] } },
    ],
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
  ],
  breaks: [
    {
      name: "an emptied text clears an input that cannot be empty",
      why: "Only a clearable input, or one that allows deselection, asks for no date.",
      edits: [
        {
          file: kernel,
          replace: 'rules.canEmpty && event.text.trim() === ""',
          with: 'event.text.trim() === ""',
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
          replace: 'const next = ask === "nothing" || valueHeld ? value : ask;',
          with: 'const next = ask === "nothing" ? value : ask;',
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
    refused({
      name: "the model keeps a text that names no date beside a value from elsewhere",
      why: "A value from elsewhere replaces the text, unless the text names it.",
      replace: 'if (beside !== date) typed = "nothing";',
      with: 'if (beside !== date && typed !== "other") typed = "nothing";',
      saying: "Action property aValueFromElsewhereReplacesTheText is violated",
    }),
    refused({
      name: "the model asks for the value beside a text that names no date",
      why: "A text that names no date asks for nothing.",
      replace: 'written(text, value, "nothing");',
      with: "written(text, value, value);",
      saying: "Invariant aTextWithoutADateAsksForNothing is violated",
    }),
    refused({
      name: "the model empties an input that cannot be empty",
      why: "Only a clearable input, or one that allows deselection, asks for no date.",
      replace: ' || (text === "none" && !canEmpty)',
      with: "",
      saying: "Invariant onlyAnInputThatCanBeEmptyAsksForNoDate is violated",
    }),
    refused({
      name: "the model opens a dropdown that the app holds",
      why: "The app alone opens and closes a dropdown that it holds.",
      replace: "(openedHeld ? opened : isOpen)",
      with: "isOpen",
      saying: "Action property aHeldDropdownChangesOnlyFromOutside is violated",
    }),
  ],
});
