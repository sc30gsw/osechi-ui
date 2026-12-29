import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/picker-input/PickerInput.tla.ts";
const kernel = "packages/dates/src/internal-picker-input-states.ts";
const differential = "tests/formal-picker-input-differential.test.ts";
const replay =
  "the picker input model takes, from each state it reaches, the steps that the kernel in packages/dates/src/internal-picker-input-states.ts gives for an opening, a choice, a submit, a clear, a dismissal and a close";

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
          replace: "const taken = (dates: Dates) => (valueHeld ? value : dates);",
          with: "const taken = (dates: Dates) => dates;",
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
      name: "the model leaves half a range at a close",
      why: "A dropdown that closes on a start with no end empties the range.",
      replace: "  asksToEmpty = opened && !isOpen && isHalf(dates);",
      with: "  asksToEmpty = false;",
      saying: "Action property aCloseLeavesNoHalfRange is violated",
    }),
    refused({
      name: "the model keeps the draft of a closed dropdown",
      why: "The next opening starts from the value.",
      replace: "  if (isOpen !== opened || next !== value) draft = next;",
      with: "  if (next !== value) draft = next;",
      saying: "Invariant aClosedDropdownHoldsNoDraft is violated",
    }),
    refused({
      name: "the model asks for a draft",
      why: "With a submit button a choice asks for nothing.",
      replace: '    draft = dates;\n    asked = "nothing";',
      with: "    draft = dates;\n    asked = dates;",
      saying: "Invariant anInputTakesWhatItAsksForLast is violated",
    }),
    refused({
      name: "the model submits half a range",
      why: "A range with no end is no value to submit.",
      replace: "!drafting || isHalf(draft)) return;",
      with: "!drafting) return;",
      saying: "Invariant theSubmitButtonNeverAsksForHalfARange is violated",
    }),
    refused({
      name: "the model closes a dropdown that the app holds",
      why: "The app alone closes a dropdown that it holds.",
      replace: "opened && (!isAsked || openedHeld)",
      with: "opened && !isAsked",
      saying: "Action property askingForDatesLeavesAHeldDropdown is violated",
    }),
    refused({
      name: "the model closes on the first of several dates",
      why: "closeOnChange never closes a dropdown that takes several dates.",
      replace: '(type === "default" || (type === "range" && dates === "last"))',
      with: '(type !== "range" || dates === "last")',
      saying: "Action property severalDatesKeepTheDropdownOpen is violated",
    }),
  ],
});
