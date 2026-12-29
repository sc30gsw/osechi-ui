import { skillChecks } from "#/scripts/skill-checks.ts";

const splitterDrag = "formal/splitter/SplitterDrag.tla.ts";
const splitterPanes = "formal/splitter/SplitterPanes.tla.ts";
const kernel = "packages/primitives/src/internal-splitter-decisions.ts";
const primitive = "packages/primitives/src/internal-splitter.ts";
const page = "packages/primitives/tests/create-splitter.browser.test.tsx";
const spec = "packages/primitives/tests/primitive-spec.browser.test.ts";
const pageReplay =
  "every step the splitter drag model takes, from every state, gives the callbacks, the active handle, the waiting frame and the size the model says";

const seed = 1049353790;

const modelRun = (model: typeof splitterDrag | typeof splitterPanes, saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = {
  run: { tool: "vitest", files: [page], testNamePattern: "drag model takes", seed },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

const disposedRun = {
  tool: "vitest",
  files: [spec],
  testNamePattern: "createSplitter\\.dispose",
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model: splitterPanes },
    { tool: "tlc", model: splitterDrag },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page], testNamePattern: "drag model takes", seed },
    disposedRun,
  ],
  breaks: [
    {
      name: "any pointer moves and ends the drag",
      why: "A second finger on the page must not take the handle from the one that holds it.",
      edits: [
        {
          file: kernel,
          replace: "  if (signal.pointer !== grip.pointer) return stays;\n",
          with: "",
        },
      ],
      steps: [modelRun(splitterDrag, "aStrayPointerChangesNothing"), pageRun],
    },
    {
      name: "a pane opens under its min",
      why: "With nearest, a collapsed pane that the others cannot give its min stays closed.",
      edits: [
        {
          file: kernel,
          replace: "  return grown < min - sizeTolerance\n",
          with: "  return grown < 0\n",
        },
      ],
      steps: [modelRun(splitterPanes, "noOpenPaneIsUnderItsMin")],
    },
    {
      name: "a handle turned off keeps its drag",
      why: "A disabled handle answers no pointer, so the drag must end with it.",
      edits: [
        {
          file: primitive,
          replace:
            '          if (isOff && state.drag?.element === element) signalDrag(state.drag, "letGo");',
          with: "          if (isOff && state.drag?.element === element) return;",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "a drag whose owner goes in its last resize ends twice",
      why: "The disposal has already told the end, so the release that called onSizeChange must not.",
      edits: [
        {
          file: primitive,
          replace: "    if (next.grip === undefined && isHeld()) letGoOf(drag, next.ends);",
          with: "    if (next.grip === undefined) letGoOf(drag, next.ends);",
        },
      ],
      steps: [
        {
          run: disposedRun,
          expect: { fail: [{ file: spec, test: "createSplitter.dispose.in-a-callback" }] },
        },
      ],
    },
    {
      name: "the model has a stray press start the drag at its own place",
      why: "The model's rule that a stray pointer changes nothing must fail when any press moves the start.",
      edits: [
        {
          file: splitterDrag,
          replace: "  const stray = isStray(pointer);\n",
          with: "  const stray = isStray(pointer);\n  from = placeOf(pointer);\n",
        },
      ],
      steps: [modelRun(splitterDrag, "aStrayPointerChangesNothing")],
    },
  ],
});
