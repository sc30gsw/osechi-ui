import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/number-input/NumberInput.tla.ts";
const text = "packages/core/src/number-text.ts";
const kernel = "packages/core/src/number-steps.ts";
const field = "packages/core/src/create-number-field.ts";
const page = "packages/core/tests/number-input-model.browser.test.tsx";
const replayOf = (held: string, clamp: string) =>
  `every step the number input model takes with the number held by ${held} and clampBehavior ${clamp} calls and shows what the model says`;

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = (held: string, clamp: string) =>
  ({
    run: { tool: "vitest", files: [page] },
    expect: { fail: [{ file: page, test: replayOf(held, clamp) }] },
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
      name: "a step past an end goes past it",
      why: "A step must stop at min and max, whatever step is.",
      edits: [
        {
          file: kernel,
          replace: "  return { value: valueOfUnits(bound ?? next, isBigInt), passed };",
          with: "  return { value: valueOfUnits(next, isBigInt), passed };",
        },
      ],
      steps: [modelRun("aStepPastAnEndStopsAtIt")],
    },
    {
      name: "leaving the field does not clamp",
      why: "A number typed past max must come back inside when the user leaves.",
      edits: [
        {
          file: kernel,
          replace: "  const passed = clamps ? passedBound(value, bounds) : undefined;",
          with: "  const passed = !clamps ? passedBound(value, bounds) : undefined;",
        },
      ],
      steps: [modelRun("leavingBringsTheNumberInside")],
    },
    {
      name: "Backspace erases two characters",
      why: "One press must take back exactly what one press typed.",
      edits: [
        {
          file: text,
          replace: "  const from = countBefore(start);",
          with: '  const from = countBefore(typed === "" ? start - 1 : start);',
        },
      ],
      steps: [modelRun("whatIsTypedCanBeErased")],
    },
    {
      name: "the field takes a number outside with clampBehavior strict",
      why: "A strict field must refuse the key that would leave its bounds.",
      edits: [
        {
          file: field,
          replace: '    (props.clampBehavior !== "strict" || isWithin(next, bounds()));',
          with: "    (props.clampBehavior !== undefined || isWithin(next, bounds()));",
        },
      ],
      steps: [pageRun("field", "strict")],
    },
    {
      name: "the field does not tell what the app wrote",
      why: "onValueChange must tell each new number, one the app writes included.",
      edits: [
        {
          file: field,
          replace: "    const isNews = told !== undefined && told !== next;",
          with: "    const isNews = told === undefined;",
        },
      ],
      steps: [pageRun("takingApp", "blur")],
    },
    {
      name: "the model has an app that refuses and still moves the number",
      why: "The rule that a refused number stays must fail when the model takes it.",
      edits: [
        {
          file: model,
          replace: '  if (owner !== "refusingApp") digits = next;',
          with: "  digits = next;",
        },
      ],
      steps: [modelRun("Action property anAppThatRefusesKeepsItsNumber is violated")],
    },
  ],
});
