import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const { splitterDrag, splitterPanes } = formalModels;
const kernel = "packages/primitives/src/internal-splitter-decisions.ts";
const primitive = "packages/primitives/src/internal-splitter.ts";
const differential = "tests/formal-splitter-differential.test.ts";
const page = "packages/primitives/tests/create-splitter.browser.test.tsx";
const panesReplay =
  "the splitter panes model takes, from each state it reaches, the sizes and the collapses that resizedPanes, collapsedPane and expandedPane give";
const dragReplay =
  "the splitter drag model takes, from each state it reaches, the step that gripAfter gives for each press, move, frame, release, cancel and loss of the handle";
const spec = "packages/primitives/tests/primitive-spec.browser.test.ts";
const pageReplay =
  "every step the splitter drag model takes, from every state, gives the callbacks, the active handle, the waiting frame and the size the model says";

const seed = 1049353790;

const kernelRun = (test: string) =>
  ({
    run: { tool: "vitest", files: [differential] },
    expect: { fail: [{ file: differential, test }] },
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
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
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
          replace: "  if (pointer !== grip.pointer) return stays;\n",
          with: "",
        },
      ],
      steps: [kernelRun(dragReplay), pageRun],
    },
    {
      name: "a pane opens under its min",
      why: "With nearest, a collapsed pane that the others cannot give its min stays closed.",
      edits: [
        {
          file: kernel,
          replace: "  return isOpened.includes(true) && breaksMin ? sizes : next;",
          with: "  return next;",
        },
      ],
      steps: [kernelRun(panesReplay)],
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
          replace: "    if (next.grip === undefined && state.drag === drag) letGoOf(drag, next.ends);",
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
      name: "the model lets a second pointer take the handle over",
      why: "The model's rule that a stray pointer changes nothing must fail when any press takes the handle.",
      edits: [{ file: splitterDrag, replace: "  /\\ IF holder \\in {Free, p}", with: "  /\\ IF TRUE" }],
      steps: [
        {
          run: { tool: "tlc", model: splitterDrag },
          expect: {
            fail: [
              {
                file: splitterDrag,
                saying: "Action property aStrayPointerChangesNothing is violated",
              },
            ],
          },
        },
        kernelRun(dragReplay),
      ],
    },
  ],
});
