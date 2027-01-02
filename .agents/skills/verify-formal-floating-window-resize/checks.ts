import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/floating-window-resize/FloatingWindowResize.tla.ts";
const states = "packages/core/src/floating-window-resize-states.ts";
const sizes = "packages/core/src/floating-window-size.ts";
const component = "packages/core/src/FloatingWindowResizeHandle.tsx";
const page = "packages/core/tests/floating-window-resize-model.browser.test.tsx";
const replay = "every step the resize model takes calls and shows what the model says";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = {
  run: { tool: "vitest", files: [page] },
  expect: { fail: [{ file: page, test: replay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    {
      tool: "vitest",
      files: ["tests/formal-kernels.test.ts"],
    },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "a release of a resize ends nothing",
      why: "An app that saves the size at the end of a resize must hear of it.",
      edits: [{ file: states, replace: '{ resize: "resting", ends: true }', with: '{ resize: "resting" }' }],
      steps: [
        modelRun("Action property eachResizeIsToldOnceAtItsStartAndOnceAtItsEnd is violated"),
      ],
    },
    {
      name: "a size is not kept under its greatest",
      why: "The limits must hold for a drag and a key alike.",
      edits: [
        {
          file: sizes,
          replace: "Math.min(Math.max(size, min), max)",
          with: "Math.max(size, min)",
        },
      ],
      steps: [modelRun("aMoveGivesTheWidthOfThePointer")],
    },
    {
      name: "the handle does not end its resize as the dimensions go",
      why: "A resize whose dimensions are taken away must end, and its handle must stop showing it.",
      edits: [
        {
          file: component,
          replace: "    state.letGo();\n    stopAndTellAfterTheUpdate();\n",
          with: "",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "the handle does not end its resize as it leaves the page",
      why: "An app that hides the handle during a resize must still hear of its end.",
      edits: [{ file: component, replace: "  onCleanup(stopAndTellAfterTheUpdate);\n", with: "" }],
      steps: [pageRun],
    },
  ],
});
