import { skillChecks } from "#/scripts/skill-checks.ts";

const modelFiles = ["tests/button-states.model.test.ts", "tests/formal-kernels.test.ts"];

export default skillChecks({
  run: [
    { tool: "tla-ts", model: "formal/button-states/button-states.model.ts" },
    { tool: "vitest", files: modelFiles },
  ],
  breaks: [
    {
      name: "loading buttons allow clicks through",
      why: "A loading Button must block onClick and prevent default.",
      edits: [
        {
          file: "packages/core/src/button-states.ts",
          replace: "  if (state.disabled || state.loading) {",
          with: "  if (state.disabled) {",
        },
      ],
      steps: [
        {
          run: { tool: "tla-ts", model: "formal/button-states/button-states.model.ts" },
          expect: {
            fail: [
              {
                file: "formal/button-states/ButtonStatesModel.tla",
                saying: "Invariant loadingNeverCallsOnClick is violated",
              },
            ],
          },
        },
      ],
    },
    {
      name: "disabled buttons allow clicks through",
      why: "A disabled Button must never call onClick.",
      edits: [
        {
          file: "packages/core/src/button-states.ts",
          replace: "  if (state.disabled || state.loading) {",
          with: "  if (state.loading) {",
        },
      ],
      steps: [
        {
          run: { tool: "tla-ts", model: "formal/button-states/button-states.model.ts" },
          expect: {
            fail: [
              {
                file: "formal/button-states/ButtonStatesModel.tla",
                saying: "Invariant disabledNeverCallsOnClick is violated",
              },
            ],
          },
        },
      ],
    },
  ],
});
