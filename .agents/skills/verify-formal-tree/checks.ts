import { skillChecks } from "#/scripts/skill-checks.ts";

const treeKeys = "formal/tree/TreeKeys.tla.ts";
const treeLoad = "formal/tree/TreeLoad.tla.ts";
const treeDrag = "formal/tree/TreeDrag.tla.ts";
const treeMove = "formal/tree/TreeMove.tla.ts";
const keys = "packages/core/src/tree-key-states.ts";
const load = "packages/core/src/tree-load-states.ts";
const drag = "packages/core/src/tree-drag-states.ts";
const move = "packages/core/src/tree-move-states.ts";
const item = "packages/core/src/tree-item.ts";
const store = "packages/core/src/create-tree.ts";
const pointer = "packages/core/src/create-tree-drag.ts";
const keyboard = "packages/core/src/create-tree-move.ts";
const page = "packages/core/tests/tree-model.browser.test.tsx";

const oneNodeOnThePage =
  "Tree with one node selected at most takes every step of its model of presses, keys and calls from the app";
const severalNodesOnThePage = (steps: string) =>
  `Tree with several nodes selected at most takes every ${steps} of its model`;
const withShift = "press of a key with Shift";
const flatOnThePage =
  "a list of FlatTreeNode takes every step that the model of Tree takes with one node selected at most";
const loadOnThePage =
  "Tree asks for the children of a node, tells the app and shows a load and its failure as the model says";
const dragOnThePage = (by: string) => `Tree marks and drops a node dragged by its ${by} as the model says`;
const moveOnThePage = (refused: string) =>
  `Tree moves a node with the keyboard as the model says when allowDrop refuses ${refused}`;

const modelRun = (model: string, rule: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying: rule }] },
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
    { tool: "vitest", files: ["tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "the left arrow goes to the row before",
      why: "The left arrow on a closed node goes to the node it is in, however many rows lie between.",
      edits: [{ file: keys, replace: '"collapse" : parentIndex(rows, at);', with: '"collapse" : at - 1;' }],
      steps: [modelRun(treeKeys, "aKeyGoesToTheNodeItNames")],
    },
    {
      name: "a range forgets where it starts",
      why: "Each press with Shift selects from the node selected last without Shift.",
      edits: [
        {
          file: keys,
          replace: "return { selected: between(event.order, anchor, event.value), anchor };",
          with: "return { selected: between(event.order, event.value, event.value), anchor };",
        },
      ],
      steps: [modelRun(treeKeys, "aRangeHoldsTheShownNodesFromItsStart")],
    },
    {
      name: "a load that was asked for again counts as loaded",
      why: "invalidateNode during a load asks for the children once more when the node next opens.",
      edits: [{ file: load, replace: 'load.stale ? "idle" : "loaded"', with: '"loaded"' }],
      steps: [modelRun(treeLoad, "aLoadEndsLoadedUnlessItIsStale")],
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
      steps: [modelRun(treeDrag, "aDraggedNodeMarksThePlaceItIsOver")],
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
      steps: [modelRun(treeMove, "aKeyGoesToTheNextFreePlaceAndMarksIt")],
    },
    {
      name: "the left arrow leaves an open node open",
      why: "The left arrow closes an open node on the page, in a Tree and in a list of FlatTreeNode.",
      edits: [
        { file: item, replace: "item.store.collapse(item.value);", with: "item.store.expand(item.value);" },
      ],
      steps: [pageRun("takes every step", oneNodeOnThePage, flatOnThePage)],
    },
    {
      name: "a range by the keyboard ends one node too early",
      why: "An arrow key with Shift selects as far as the node that the focus goes to.",
      edits: [
        {
          file: item,
          replace: "selectRange(item, listed, value);",
          with: "selectRange(item, listed, item.value);",
        },
      ],
      steps: [pageRun("a key with Shift", severalNodesOnThePage(withShift))],
    },
    {
      name: "a load that ends is not told to the tree",
      why: "A node whose children have come is no longer busy.",
      edits: [{ file: store, replace: '      keepLoad(value, "resolve");\n', with: "" }],
      steps: [pageRun("asks for the children", loadOnThePage)],
    },
    {
      name: "the page does not say that a node is carried with the one dragged",
      why: "A node dragged over its own child marks nothing.",
      edits: [
        {
          file: pointer,
          replace: "const carried = store.getNodePath(value)?.includes(dragged) === true;",
          with: "const carried = false;",
        },
      ],
      steps: [pageRun("marks and drops", dragOnThePage("row"), dragOnThePage("handle"))],
    },
    {
      name: "the keyboard moves a node without asking allowDrop",
      why: "A key passes over each place that the app refuses.",
      edits: [
        {
          file: keyboard,
          replace: "treeMoveAfter(from, key, rows(), allows)",
          with: "treeMoveAfter(from, key, rows(), () => true)",
        },
      ],
      steps: [pageRun("a drop after a node", moveOnThePage("a drop after a node"))],
    },
    {
      name: "the model drops a node on its own child",
      why: "The model's rule that a node never goes into itself must fail when a mark on its child is taken.",
      edits: [
        {
          file: treeDrag,
          replace: "const carried = dragged !== none && isCarried(row);",
          with: "const carried = false;",
        },
      ],
      steps: [modelRun(treeDrag, "aNodeNeverGoesIntoItself")],
    },
  ],
});
