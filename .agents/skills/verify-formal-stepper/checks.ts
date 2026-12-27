import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.stepper;
const kernel = "packages/core/src/stepper-states.ts";
const hook = "packages/core/src/create-stepper.ts";
const differential = "tests/formal-stepper-differential.test.ts";
const page = "packages/core/tests/stepper-model.browser.test.tsx";
const replay =
  "the stepper model takes, from each state it reaches, the steps that the kernel in packages/core/src/stepper-states.ts gives for a press, a control, an index the app writes, and steps that come and go";
const contentReplay = "in every state of the stepper model the kernel shows the content of one step";
const pageReplay = "a Stepper that holds its step takes every step of its model";

const modelBreak = (name: string, why: string, replace: string, by: string, rule: string) => ({
  name,
  why,
  edits: [{ file: model, replace, with: by }],
  steps: [
    { run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying: rule }] } },
  ],
});

const kernelBreak = (name: string, why: string, replace: string, by: string, test: string) => ({
  name,
  why,
  edits: [{ file: kernel, replace, with: by }],
  steps: [
    {
      run: { tool: "vitest" as const, files: [differential] },
      expect: { fail: [{ file: differential, test }] },
    },
  ],
});

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts", page] },
  ],
  breaks: [
    kernelBreak(
      "next stops at the last step though there is a Stepper.Completed",
      "Where there is a Stepper.Completed, next leads to it.",
      "(withCompleted ? count : count - 1)",
      "count - 1",
      replay,
    ),
    kernelBreak(
      "a later step takes a press in a linear stepper",
      "With allowNextStepsSelect off only completed steps are selected.",
      '(step.state === "stepCompleted" || step.allowNextStepsSelect)',
      "true",
      replay,
    ),
    kernelBreak(
      "Completed shows beside the last step",
      "Completed shows its content only past the last step.",
      "active > count - 1",
      "active >= count - 1",
      contentReplay,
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
      "the model's next goes past the end",
      "The model's rule that next stops at the end must fail when it goes on.",
      "count > 0 /\\ active < End",
      "count > 0 /\\ active < Most + 1",
      "Action property nextStopsAtTheEnd is violated",
    ),
    modelBreak(
      "the model's refused press moves",
      "The model's rule that a refusal moves nothing must fail when it moves the step.",
      "RefusePress(step) == owner = \"app\" /\\ Selectable(step) /\\ Refuse",
      "RefusePress(step) == owner = \"app\" /\\ Selectable(step) /\\ Ask(step)",
      "Action property aRefusalMovesNothing is violated",
    ),
    modelBreak(
      "the model's removed step takes the active index with it",
      "The model's rule that steps that come and go move nothing must fail when one does.",
      "  /\\ count' = count - 1\n  /\\ UNCHANGED <<owner, linear, active, completed>>",
      "  /\\ count' = count - 1\n  /\\ active' = 0\n  /\\ UNCHANGED <<owner, linear, completed>>",
      "Action property stepsThatComeAndGoMoveNothing is violated",
    ),
  ],
});
