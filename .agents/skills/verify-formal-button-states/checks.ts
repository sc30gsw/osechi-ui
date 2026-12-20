import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.buttonStates;
const kernel = "packages/core/src/button-states.ts";
const differential = "tests/formal-differential.test.ts";
const replay = "the button states model takes, from each state it reaches, the steps that the kernel in packages/core/src/button-states.ts gives";

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
  ],
  breaks: [
    {
      name: "a loading button lets a click through",
      why: "A loading Button must block onClick and prevent default.",
      edits: [{ file: kernel, replace: "  if (state.disabled || state.loading) {", with: "  if (state.disabled) {" }],
      steps: [{ run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } }],
    },
    {
      name: "a disabled button lets a click through",
      why: "A disabled Button must never call onClick.",
      edits: [{ file: kernel, replace: "  if (state.disabled || state.loading) {", with: "  if (state.loading) {" }],
      steps: [{ run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } }],
    },
    {
      name: "the model lets a loading click through",
      why: "The model's rule that a loading Button never calls onClick must fail when its click outcome lets one through.",
      edits: [{ file: model, replace: "  IF isDisabled \\/ isLoading THEN \"prevented\" ELSE \"handled\"", with: "  IF isDisabled THEN \"prevented\" ELSE \"handled\"" }],
      steps: [
        { run: { tool: "tlc", model }, expect: { fail: [{ file: model, saying: "Invariant loadingNeverCallsOnClick is violated" }] } },
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } },
      ],
    },
    {
      name: "a data-disabled button stops taking focus",
      why: "Button 25: a Button given data-disabled keeps taking focus, so only disabled may refuse it.",
      edits: [{ file: kernel, replace: "    disabled: state.disabled,\n", with: "    disabled: state.disabled || state.dataDisabled,\n" }],
      steps: [{ run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } }],
    },
    {
      name: "the model refuses focus to a data-disabled button",
      why: "The model's rule that a Button without disabled takes focus must fail when focusing is refused by data-disabled.",
      edits: [{ file: model, replace: "  /\\ ~attributes.disabled\n", with: "  /\\ ~attributes.dataDisabled\n" }],
      steps: [{ run: { tool: "tlc", model }, expect: { fail: [{ file: model, saying: "Invariant aButtonWithoutDisabledTakesFocus is violated" }] } }],
    },
    {
      name: "the loader unmounts before its leaving transition ends",
      why: "The loader stays mounted until its leaving transition ends.",
      edits: [{ file: kernel, replace: "  return phase !== \"idle\";", with: "  return phase !== \"idle\" && phase !== \"leaving\";" }],
      steps: [{ run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } }],
    },
    {
      name: "the model lets a Button become disabled while it has focus",
      why: "The model leaves a focused Button's disabled step out, so a disabled Button never holds focus.",
      edits: [{ file: model, replace: "  /\\ disabled \\/ ~focused\n", with: "  /\\ TRUE\n" }],
      steps: [{ run: { tool: "tlc", model }, expect: { fail: [{ file: model, saying: "Invariant disabledNeverHoldsFocus is violated" }] } }],
    },
  ],
});
