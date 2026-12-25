import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.datesSelection;
const kernel = "packages/dates/src/internal-selection.ts";
const differential = "tests/formal-dates-selection-differential.test.ts";
const replay =
  "the dates selection model takes, from each state it reaches, the steps that the kernel in packages/dates/src/internal-selection.ts gives for a pick, a hover, a leave, a preset, a value from outside and a change of type";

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
      name: "a second pick before the start is asked for as it came",
      why: "A range is asked for in date order, whichever end is picked first.",
      edits: [
        {
          file: kernel,
          replace: "  return date < start ? [date, start] : [start, date];",
          with: "  return [start, date];",
        },
      ],
      steps: [kernelRun],
    },
    {
      name: "a second pick of the start makes a range of one date without being allowed to",
      why: "Without allowSingleDateInRange a second pick of the start takes the start back.",
      edits: [
        {
          file: kernel,
          replace:
            "  if (isSamePeriod(start, date, rules.period) && !rules.allowSingleDateInRange) {",
          with: "  if (start === date && !rules.allowSingleDateInRange) {",
        },
      ],
      steps: [kernelRun],
    },
    {
      name: "a pick keeps the hovered date",
      why: "The preview belongs to the start that was picked, so the pick that ends the range ends it.",
      edits: [
        {
          file: kernel,
          replace:
            '    case "pick":\n      return {\n        selection: { selected: selection.selected, hovered: null },',
          with: '    case "pick":\n      return {\n        selection,',
        },
      ],
      steps: [kernelRun],
    },
    {
      name: "a value from outside keeps the hover of a range that has no start left",
      why: "When the app fills or empties the range or changes the type, no start is left to preview from.",
      edits: [
        {
          file: kernel,
          replace:
            "          hovered: pickedStart(event.selected) === null ? null : selection.hovered,",
          with: "          hovered: selection.hovered,",
        },
      ],
      steps: [kernelRun],
    },
    {
      name: "the model asks for a second pick as it came",
      why: "The model's rule that an asked range is in order must fail when a pick before the start stays second.",
      edits: [
        {
          file: model,
          replace: "    [] date < PickedStart -> <<date, PickedStart>>\n",
          with: "",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Invariant anAskedRangeIsInOrder is violated" }],
          },
        },
        kernelRun,
      ],
    },
    {
      name: "the model lets a pick write the value the app holds",
      why: "The model's rule that a value the app holds changes only from outside must fail when a pick writes it.",
      edits: [
        {
          file: model,
          replace: "  /\\ value' = IF controlled THEN value ELSE ValueAfter(date)",
          with: "  /\\ value' = ValueAfter(date)",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              {
                file: model,
                saying: "Action property aControlledValueChangesOnlyFromOutside is violated",
              },
            ],
          },
        },
        kernelRun,
      ],
    },
  ],
});
