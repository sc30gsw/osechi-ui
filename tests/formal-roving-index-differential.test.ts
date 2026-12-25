import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import {
  moveOf,
  settledIndex,
  targetOf,
} from "#/packages/primitives/src/internal-roving-decisions.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import {
  rovingIndexStart,
  rovingIndexSuccessors,
} from "#/tests/support/formal-roving-index-successors.ts";

const model = formalModels.rovingIndex;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes RovingIndex and reaches 3027 states: a list that goes round, one that ends and a grid of two columns, of up to four items, each enabled or disabled, with the tab stop, the focus and the index the last step asked for",
  { tags: ["rule:restated-model-roving-index-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(3027);
  },
);

test(
  "the roving index model starts at the item, and takes from each state it reaches the steps, that the kernel in packages/primitives/src/internal-roving-decisions.ts gives for a key, a click, a script that moves focus, a new total and an item disabled or enabled",
  { tags: ["rule:restated-model-roving-index-tied"] },
  async () => {
    const starts = [...(await graph()).states.values()].filter(({ initial }) => initial);

    expect(starts.filter(({ vars }) => vars.active !== rovingIndexStart(vars))).toEqual([]);
    expect(disagreementsOf(await graph(), model, rovingIndexSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the roving index model when a disabled item keeps the tab stop, and the model disagrees with a kernel whose list never goes round",
  { tags: ["rule:restated-model-roving-index-tied"] },
  async () => {
    const leavesDisabled = "  ELSE IF index \\in off THEN SmallestOr(EnabledOf(count, off), 0)\n";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(leavesDisabled);
    const broken = await runTlc(model, { source: source.replace(leavesDisabled, "") });
    const neverGoesRound: typeof targetOf = (move, from, items, layout) =>
      targetOf(move, from, items, { ...layout, loop: false });

    expect(broken.rule).toBe("tabReachesAnEnabledItem");
    expect(
      disagreementsOf(await graph(), model, (vars) =>
        rovingIndexSuccessors(vars, {
          moveOf,
          settledIndex,
          targetOf: neverGoesRound,
        }),
      ),
    ).not.toEqual([]);
  },
);
