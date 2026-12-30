import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/button-states/ButtonStates.tla.ts";
const kernel = "packages/core/src/button-states.ts";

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
      name: "a loading button lets a click through",
      why: "A loading Button must block onClick and prevent default.",
      edits: [{ file: kernel, replace: "  if (state.disabled || state.loading) {", with: "  if (state.disabled) {" }],
      steps: [modelRun("aClickIsHandledExactlyWhenTheButtonIsEnabledAndNotLoading")],
    },
    {
      name: "a disabled button lets a click through",
      why: "A disabled Button must never call onClick.",
      edits: [{ file: kernel, replace: "  if (state.disabled || state.loading) {", with: "  if (state.loading) {" }],
      steps: [modelRun("aClickIsHandledExactlyWhenTheButtonIsEnabledAndNotLoading")],
    },
    {
      name: "a data-disabled button stops taking focus",
      why: "Button 25: a Button given data-disabled keeps taking focus, so only disabled may refuse it.",
      edits: [{ file: kernel, replace: "    disabled: state.disabled,\n", with: "    disabled: state.disabled || state.dataDisabled,\n" }],
      steps: [modelRun("attributesMatchTheProps")],
    },
    {
      name: "the loader unmounts before its leaving transition ends",
      why: "The loader stays mounted until its leaving transition ends.",
      edits: [{ file: kernel, replace: "  return phase !== \"idle\";", with: "  return phase !== \"idle\" && phase !== \"leaving\";" }],
      steps: [modelRun("loaderMountedWhileLoadingOrLeaving")],
    },
  ],
});
