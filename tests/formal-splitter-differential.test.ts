import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { gripAfter } from "#/packages/primitives/src/internal-splitter-decisions.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import {
  splitterDragSuccessors,
  splitterPanesSuccessors,
} from "#/tests/support/formal-splitter-successors.ts";

const { splitterDrag, splitterPanes } = formalModels;
const graphs = { drag: checkedGraph(splitterDrag), panes: checkedGraph(splitterPanes) };

test(
  "TLC passes SplitterPanes and SplitterDrag and reaches 4080 and 84 states: three lists of three panes resized, collapsed and expanded in any order, and two pointers that press, move, release and cancel over one handle",
  { tags: ["rule:restated-model-splitter-tied"] },
  async () => {
    expect((await graphs.panes).states.size).toBe(4080);
    expect((await graphs.drag).states.size).toBe(84);
  },
);

test(
  "the splitter panes model takes, from each state it reaches, the sizes and the collapses that resizedPanes, collapsedPane and expandedPane give",
  { tags: ["rule:restated-model-splitter-tied"] },
  async () => {
    expect(disagreementsOf(await graphs.panes, splitterPanes, splitterPanesSuccessors)).toEqual([]);
  },
);

test(
  "the splitter drag model takes, from each state it reaches, the step that gripAfter gives for each press, move, frame, release, cancel and loss of the handle",
  { tags: ["rule:restated-model-splitter-tied"] },
  async () => {
    expect(disagreementsOf(await graphs.drag, splitterDrag, splitterDragSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses a drag that a second pointer takes over, and the model disagrees with a kernel that lets it",
  { tags: ["rule:restated-model-splitter-tied"] },
  async () => {
    const guard = "holder \\in {Free, p}\n";
    const source = readFileSync(join(repositoryRoot, splitterDrag), "utf8");
    expect(source).toContain(guard);
    const broken = await runTlc(splitterDrag, { source: source.replace(guard, "TRUE\n") });
    const takenOver = (vars: Parameters<typeof splitterDragSuccessors>[0]) =>
      splitterDragSuccessors(vars, (grip, signal) =>
        gripAfter(signal.kind === "press" ? undefined : grip, signal),
      );

    expect(broken.rule).toBe("aDragStartsOnlyWithNoneGoingOn");
    expect(disagreementsOf(await graphs.drag, splitterDrag, takenOver)).not.toEqual([]);
  },
);
