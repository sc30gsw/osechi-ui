import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/stepper/Stepper.tla.ts";
const kernel = "packages/core/src/stepper-states.ts";
const hook = "packages/core/src/create-stepper.ts";
const page = "packages/core/tests/stepper-model.browser.test.tsx";
const pageReplay = "a Stepper that holds its step takes every step of its model";

const ruleBreak =
  (file: string) => (name: string, why: string, replace: string, by: string, rule: string) => ({
    name,
    why,
    edits: [{ file, replace, with: by }],
    steps: [
      { run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying: rule }] } },
    ],
  });
const kernelBreak = ruleBreak(kernel);
const modelBreak = ruleBreak(model);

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
    kernelBreak(
      "next stops at the last step though there is a Stepper.Completed",
      "Where there is a Stepper.Completed, next leads to it.",
      "(withCompleted ? count : count - 1)",
      "count - 1",
      "nextStopsAtTheEnd",
    ),
    kernelBreak(
      "a later step takes a press in a linear stepper",
      "With allowNextStepsSelect off only completed steps are selected.",
      '(step.state === "stepCompleted" || step.allowNextStepsSelect)',
      "true",
      "aLinearStepperIsPressedOnlyBackwards",
    ),
    kernelBreak(
      "Completed shows beside the last step",
      "Completed shows its content only past the last step.",
      "active > count - 1",
      "active >= count - 1",
      "oneContentShowsAtMost",
    ),
    {
      name: "the controller does not hear of Stepper.Completed",
      why: "next of the controller must lead to the Stepper.Completed that the Stepper has.",
      edits: [
        {
          file: hook,
          replace: "const registered = { count, withCompleted };",
          with: "const registered = { count, withCompleted: withCompleted && count < 0 };",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [page] },
          expect: { fail: [{ file: page, test: pageReplay }] },
        },
      ],
    },
    modelBreak(
      "the model's refused press moves",
      "The model's rule that a refusal moves nothing must fail when it moves the step.",
      "  const before = active;\n  ask(active);\n",
      "  const before = active;\n  ask(0);\n",
      "aRefusalMovesNothing",
    ),
    modelBreak(
      "the model's removed step takes the active index with it",
      "The model's rule that steps that come and go move nothing must fail when one does.",
      "  if (count > 0) count -= 1;\n",
      "  if (count > 0) count -= 1;\n  active = 0;\n",
      "stepsThatComeAndGoMoveNothing",
    ),
  ],
});
