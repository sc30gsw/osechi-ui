import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/app-shell-resize/AppShellResize.tla.ts";
const kernel = "packages/core/src/app-shell-resize-states.ts";
const controller = "packages/core/src/create-app-shell-resize.ts";
const handle = "packages/core/src/app-shell-handle.tsx";
const page = "packages/core/tests/app-shell-resize-model.browser.test.tsx";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = {
  run: { tool: "vitest", files: [page] },
  expect: {
    fail: [
      {
        file: page,
        test: "every step the app shell resize model takes with the threshold 1 and the first size 0 calls and shows what the model says",
      },
    ],
  },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "a cancelled drag forgets the collapse it told",
      why: "An app that hid the section during the drag must be told to show it again.",
      edits: [
        {
          file: kernel,
          replace: "    ...crossing(drag.collapsed, isCollapsed(limits, drag.from)),\n",
          with: "",
        },
      ],
      steps: [modelRun("aCancelTakesBackACollapse")],
    },
    {
      name: "a second handle takes the drag over",
      why: "Two fingers on two handles must not mix their sizes.",
      edits: [
        {
          file: kernel,
          replace: '    if (drag !== undefined) return { state };\n    const collapsed',
          with: "    const collapsed",
        },
      ],
      steps: [modelRun("oneDragAtATime")],
    },
    {
      name: "the controller never tells the end",
      why: "An app that saves the sizes at the end of a drag must hear of it.",
      edits: [
        {
          file: controller,
          replace: "      if (end !== undefined) options.onResizeEnd?.(withSize(end));\n",
          with: "",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "the handle takes a cancelled drag for a release",
      why: "A drag that the browser takes away must not change the size.",
      edits: [
        {
          file: handle,
          replace: 'end(canceled ? "cancel" : "release", room())',
          with: 'end("release", room())',
        },
      ],
      steps: [pageRun],
    },
    {
      name: "the model has a release that ends nothing",
      why: "The model's rule that a release ends with the last size must fail when a release calls nothing.",
      edits: [
        {
          file: model,
          replace: '  take({ name: "release" });\n  if (ended',
          with: "  drag = undefined;\n  if (ended",
        },
      ],
      steps: [modelRun("aReleaseEndsWithTheLastSize")],
    },
  ],
});
