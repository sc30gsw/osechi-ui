import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const { treeKeys, treeLoad, treeDrag, treeMove } = formalModels;
const keys = "packages/core/src/tree-key-states.ts";
const load = "packages/core/src/tree-load-states.ts";
const drag = "packages/core/src/tree-drag-states.ts";
const move = "packages/core/src/tree-move-states.ts";
const differential = "tests/formal-tree-differential.test.ts";
const page = "packages/core/tests/tree-model.browser.test.tsx";

const keysReplay =
  "the TreeKeys model takes, from each state it reaches, the steps that the kernel in packages/core/src/tree-key-states.ts gives for a click, a key and the app";
const loadReplay =
  "the TreeLoad model takes, from each state it reaches, the steps that the kernel in packages/core/src/tree-load-states.ts gives for each command of the store and each end of a load";
const dragReplay =
  "the TreeDrag model takes, from each state it reaches, the steps that the kernel in packages/core/src/tree-drag-states.ts gives for each event of a drag";
const moveReplay =
  "the TreeMove model takes, from each state it reaches, the steps that the kernel in packages/core/src/tree-move-states.ts gives for each key and for the focus that leaves";

const oneNodeOnThePage =
  "Tree with one node selected at most takes every step of its model of presses, keys and calls from the app";
const severalNodesOnThePage = (steps: string) =>
  `Tree with several nodes selected at most takes every ${steps} of its model`;
const withShift = "click, press with Shift and call from the app";
const flatOnThePage =
  "a list of FlatTreeNode takes every step that the model of Tree takes with one node selected at most";
const loadOnThePage =
  "Tree asks for the children of a node, tells the app and shows a load and its failure as the model says";
const dragOnThePage = (by: string) => `Tree marks and drops a node dragged by its ${by} as the model says`;
const moveOnThePage = (refused: string) =>
  `Tree moves a node with the keyboard as the model says when allowDrop refuses ${refused}`;

const kernelRun = (test: string) =>
  ({
    run: { tool: "vitest", files: [differential], testNamePattern: "model takes" },
    expect: { fail: [{ file: differential, test }] },
  }) as const;
const pageRun = (testNamePattern: string, ...tests: readonly string[]) =>
  ({
    run: { tool: "vitest", files: [page], testNamePattern },
    expect: { fail: tests.map((test) => ({ file: page, test })) },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model: treeKeys },
    { tool: "tlc", model: treeLoad },
    { tool: "tlc", model: treeDrag },
    { tool: "tlc", model: treeMove },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "the left arrow goes to the row before",
      why: "The left arrow on a closed node goes to the node it is in, however many rows lie between.",
      edits: [{ file: keys, replace: '"collapse" : parentIndex(rows, at);', with: '"collapse" : at - 1;' }],
      steps: [
        kernelRun(keysReplay),
        pageRun("takes every step", oneNodeOnThePage, flatOnThePage),
      ],
    },
    {
      name: "a range forgets where it starts",
      why: "Each press with Shift selects from the node selected last without Shift.",
      edits: [
        {
          file: keys,
          replace: "return { selected: between(event.order, anchor, event.value), anchor };",
          with: "return { selected: between(event.order, anchor, event.value), anchor: event.value };",
        },
      ],
      steps: [kernelRun(keysReplay), pageRun("press with Shift", severalNodesOnThePage(withShift))],
    },
    {
      name: "a load that was asked for again counts as loaded",
      why: "invalidateNode during a load asks for the children once more when the node next opens.",
      edits: [{ file: load, replace: 'load.stale ? "idle" : "loaded"', with: '"loaded"' }],
      steps: [kernelRun(loadReplay), pageRun("asks for the children", loadOnThePage)],
    },
    {
      name: "a node can be dropped into itself",
      why: "A node that goes into its own child leaves the tree with everything in it.",
      edits: [
        {
          file: drag,
          replace: "if (drag.dragged === null || event.carried) return drag;",
          with: "if (drag.dragged === null) return drag;",
        },
      ],
      steps: [
        kernelRun(dragReplay),
        pageRun("marks and drops", dragOnThePage("row"), dragOnThePage("handle")),
      ],
    },
    {
      name: "the keyboard leaves out the place in a node when the one after its last child is refused",
      why: "The same place has two names, and a move reaches it by the one that allowDrop takes.",
      edits: [
        {
          file: move,
          replace: "if (parent === -1 || allows(after)) return after;",
          with: "if (parent === -1 || after !== null) return after;",
        },
      ],
      steps: [
        kernelRun(moveReplay),
        pageRun("a drop after a node", moveOnThePage("a drop after a node")),
      ],
    },
    {
      name: "the model drops a node on its own child",
      why: "The model's rule that a node never goes into itself must fail when a mark on its child is taken.",
      edits: [
        {
          file: treeDrag,
          replace: "IF dragged = None \\/ node \\in Carried(dragged)\n     THEN UNCHANGED <<target, position>>\n     ELSE target' = node",
          with: "IF dragged = None\n     THEN UNCHANGED <<target, position>>\n     ELSE target' = node",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model: treeDrag },
          expect: {
            fail: [{ file: treeDrag, saying: "Invariant aNodeNeverGoesIntoItself is violated" }],
          },
        },
        kernelRun(dragReplay),
      ],
    },
  ],
});
