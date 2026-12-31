import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { treeDragAfter } from "#/packages/core/src/tree-drag-states.ts";
import { treeSelectionAfter } from "#/packages/core/src/tree-key-states.ts";
import { treeLoadAfter } from "#/packages/core/src/tree-load-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import type { FormalModel } from "#/scripts/formal-models.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import {
  treeDragSuccessors,
  treeKeysSuccessors,
  treeLoadSuccessors,
  treeMoveSuccessors,
} from "#/tests/support/formal-tree-successors.ts";

const { treeDrag, treeKeys, treeLoad, treeMove } = formalModels;

const checked = new Map<FormalModel, Promise<StateGraph>>();

function graphOf(model: FormalModel): Promise<StateGraph> {
  const graph = checked.get(model) ?? checkedGraph(model);
  checked.set(model, graph);
  return graph;
}

async function ruleBrokenBy(model: FormalModel, text: string, by: string) {
  const source = readFileSync(join(repositoryRoot, model), "utf8");
  expect(source).toContain(text);
  return (await runTlc(model, { source: source.replace(text, by) })).rule;
}

test(
  "TLC passes TreeKeys and reaches 649 states: which of two nested branches are open, which of four nodes are selected, where a range starts and which node has the focus, with one node selected at most and with several",
  { tags: ["rule:restated-model-tree-tied"] },
  async () => {
    expect((await graphOf(treeKeys)).states.size).toBe(649);
  },
);

test(
  "the TreeKeys model takes, from each state it reaches, the steps that the kernel in packages/core/src/tree-key-states.ts gives for a click, a key and the app",
  { tags: ["rule:restated-model-tree-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(treeKeys), treeKeys, treeKeysSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the TreeKeys model when ArrowLeft goes to a hidden node, and the model disagrees with a kernel whose range forgets where it starts",
  { tags: ["rule:restated-model-tree-tied"] },
  async () => {
    expect(
      await ruleBrokenBy(
        treeKeys,
        "ELSE Moves(IF Parent[focused] = None THEN focused ELSE Parent[focused])",
        "ELSE Moves(3)",
      ),
    ).toBe("focusRestsOnAShownNode");
    expect(
      disagreementsOf(await graphOf(treeKeys), treeKeys, (vars) =>
        treeKeysSuccessors(vars, {
          treeSelectionAfter: (selection, event, multiple) => {
            const next = treeSelectionAfter(selection, event, multiple);
            return event.type === "range" ? { ...next, anchor: event.value } : next;
          },
        }),
      ),
    ).not.toEqual([]);
  },
);

test(
  "TLC passes TreeLoad and reaches 50 states: whether a node is open, its children known, loading, loaded or failed, and asked for again",
  { tags: ["rule:restated-model-tree-tied"] },
  async () => {
    expect((await graphOf(treeLoad)).states.size).toBe(50);
  },
);

test(
  "the TreeLoad model takes, from each state it reaches, the steps that the kernel in packages/core/src/tree-load-states.ts gives for each command of the store and each end of a load",
  { tags: ["rule:restated-model-tree-tied"] },
  async () => {
    expect(
      disagreementsOf(await graphOf(treeLoad), treeLoad, (vars) => treeLoadSuccessors(vars)),
    ).toEqual([]);
  },
);

test(
  "TLC refuses the TreeLoad model when a load that was asked for again counts as loaded, and the model disagrees with a kernel that does the same",
  { tags: ["rule:restated-model-tree-tied"] },
  async () => {
    expect(await ruleBrokenBy(treeLoad, 'IF stale THEN "idle" ELSE "loaded"', '"loaded"')).toBe(
      "aStaleNodeIsNeverCalledLoaded",
    );
    expect(
      disagreementsOf(await graphOf(treeLoad), treeLoad, (vars) =>
        treeLoadSuccessors(vars, (load, event) => {
          const next = treeLoadAfter(load, event);
          return event === "resolve" ? { ...next, status: "loaded" } : next;
        }),
      ),
    ).not.toEqual([]);
  },
);

test(
  "TLC passes TreeDrag and reaches 90 states: which of three nodes is dragged, by itself or by its handle, and which place it would be dropped at",
  { tags: ["rule:restated-model-tree-tied"] },
  async () => {
    expect((await graphOf(treeDrag)).states.size).toBe(90);
  },
);

test(
  "the TreeDrag model takes, from each state it reaches, the steps that the kernel in packages/core/src/tree-drag-states.ts gives for each event of a drag",
  { tags: ["rule:restated-model-tree-tied"] },
  async () => {
    expect(
      disagreementsOf(await graphOf(treeDrag), treeDrag, (vars) => treeDragSuccessors(vars)),
    ).toEqual([]);
  },
);

test(
  "TLC refuses the TreeDrag model when a node can be dropped on its own child, and the model disagrees with a kernel that allows it",
  { tags: ["rule:restated-model-tree-tied"] },
  async () => {
    expect(
      await ruleBrokenBy(
        treeDrag,
        "IF dragged = None \\/ node \\in Carried(dragged)\n     THEN UNCHANGED <<target, position>>\n     ELSE target' = node",
        "IF dragged = None\n     THEN UNCHANGED <<target, position>>\n     ELSE target' = node",
      ),
    ).toBe("aNodeNeverGoesIntoItself");
    expect(
      disagreementsOf(await graphOf(treeDrag), treeDrag, (vars) =>
        treeDragSuccessors(vars, (drag, event) =>
          treeDragAfter(drag, event.type === "over" ? { ...event, carried: false } : event),
        ),
      ),
    ).not.toEqual([]);
  },
);

test(
  "TLC passes TreeMove and reaches 111 states: a move by the keys of each of four nodes to each place, where the app allows every place, none inside a node, or none after one",
  { tags: ["rule:restated-model-tree-tied"] },
  async () => {
    expect((await graphOf(treeMove)).states.size).toBe(111);
  },
);

test(
  "the TreeMove model takes, from each state it reaches, the steps that the kernel in packages/core/src/tree-move-states.ts gives for each key and for the focus that leaves",
  { tags: ["rule:restated-model-tree-tied"] },
  async () => {
    expect(
      disagreementsOf(await graphOf(treeMove), treeMove, (vars) => treeMoveSuccessors(vars)),
    ).toEqual([]);
  },
);

test(
  "TLC refuses the TreeMove model when Enter drops a node where it was picked up, and the model disagrees with a kernel that never drops",
  { tags: ["rule:restated-model-tree-tied"] },
  async () => {
    expect(
      await ruleBrokenBy(
        treeMove,
        "IF IsStart(moved, gap, depth) \\/ to = Nowhere",
        "IF to = Nowhere",
      ),
    ).toBe("aDropGoesWhereTheMarkWas");
    expect(
      disagreementsOf(await graphOf(treeMove), treeMove, (vars) =>
        treeMoveSuccessors(vars, { treeMoveDrops: () => null }),
      ),
    ).not.toEqual([]);
  },
);
