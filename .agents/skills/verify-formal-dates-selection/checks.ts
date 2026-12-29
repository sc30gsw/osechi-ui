import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/dates-selection/DatesSelection.tla.ts";
const kernel = "packages/dates/src/internal-selection.ts";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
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
      steps: [modelRun("aPickAsksForTheDatesItsTypeAndItsRulesSay")],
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
      steps: [modelRun("aPickAsksForTheDatesItsTypeAndItsRulesSay")],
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
      steps: [modelRun("aPickEndsTheHover")],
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
      steps: [modelRun("aNewValueKeepsTheHoverOfAStartedRangeAlone")],
    },
    {
      name: "the model lets a pick write the value the app holds",
      why: "The model's rule that a controlled value changes only from outside must fail when a picker the app holds writes it.",
      edits: [
        {
          file: model,
          replace: "  if (!controlled) receive(requested.type, asked[0]);",
          with: "  receive(requested.type, asked[0]);",
        },
      ],
      steps: [modelRun("aControlledValueChangesOnlyFromOutside")],
    },
  ],
});
