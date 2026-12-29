import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { groupAfterOpen } from "#/packages/core/src/tooltip-group-states.ts";
import { tooltipAfter } from "#/packages/core/src/tooltip-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { type FormalModel, formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import {
  tooltipGroupSuccessors,
  tooltipSuccessors,
} from "#/tests/support/formal-tooltip-successors.ts";

const { tooltip, tooltipGroup } = formalModels;

const checked = new Map<FormalModel, Promise<StateGraph>>();
function graph(model: FormalModel): Promise<StateGraph> {
  const known = checked.get(model) ?? checkedGraph(model);
  checked.set(model, known);
  return known;
}

function brokenBy(model: FormalModel, right: string, wrong: string) {
  const source = readFileSync(join(repositoryRoot, model), "utf8");
  expect(source).toContain(right);
  return runTlc(model, { source: source.replace(right, wrong) });
}

const tags = ["rule:restated-model-tooltip-tied" as const];

test(
  "TLC passes Tooltip and reaches 2624 states: open or closed, what it waits for, whether Escape still keeps a move and the focus from opening it, whether the pointer and the focus are on it, and every setting",
  { tags },
  async () => {
    expect((await graph(tooltip)).states.size).toBe(2624);
  },
);

test(
  "TLC passes TooltipGroup and reaches 92 states: which of three tooltips is open, waits or is under the pointer, and whether the group is warm, with and without delays",
  { tags },
  async () => {
    expect((await graph(tooltipGroup)).states.size).toBe(92);
  },
);

test(
  "the Tooltip model takes, from each state it reaches, the steps that the kernel in packages/core/src/tooltip-states.ts gives for the pointer, the focus, a press, an Escape, a delay, an agent and the app",
  { tags },
  async () => {
    expect(disagreementsOf(await graph(tooltip), tooltip, tooltipSuccessors)).toEqual([]);
  },
);

test(
  "the TooltipGroup model takes, from each state it reaches, the steps that the kernels in packages/core/src/tooltip-group-states.ts and packages/core/src/tooltip-states.ts give together",
  { tags },
  async () => {
    expect(
      disagreementsOf(await graph(tooltipGroup), tooltipGroup, tooltipGroupSuccessors),
    ).toEqual([]);
  },
);

test(
  "TLC refuses the Tooltip model when Escape hides nothing, and the model disagrees with a kernel that ignores Escape",
  { tags },
  async () => {
    const broken = await brokenBy(
      tooltip,
      "THEN Becomes(FALSE) /\\ dismissed' = TRUE",
      "THEN Ignored /\\ dismissed' = TRUE",
    );
    const ignoresEscape: typeof tooltipAfter = (ask, state, settings) =>
      ask === "escape" ? state : tooltipAfter(ask, state, settings);

    expect(broken.rule).toBe("escapeHidesItWithoutAMove");
    expect(
      disagreementsOf(await graph(tooltip), tooltip, (vars) =>
        tooltipSuccessors(vars, ignoresEscape),
      ),
    ).not.toEqual([]);
  },
);

test(
  "TLC refuses the TooltipGroup model when the tooltip that was open stays open beside the next, and the model disagrees with a kernel that closes none",
  { tags },
  async () => {
    const broken = await brokenBy(
      tooltipGroup,
      "opened' = [n \\in Members |-> n = m]",
      "opened' = [opened EXCEPT ![m] = TRUE]",
    );
    const closesNone: typeof groupAfterOpen = (group, opened, afterItsDelay) => ({
      ...groupAfterOpen(group, opened, afterItsDelay),
      closes: [],
    });

    expect(broken.rule).toBe("atMostOneIsOpen");
    expect(
      disagreementsOf(await graph(tooltipGroup), tooltipGroup, (vars) =>
        tooltipGroupSuccessors(vars, closesNone),
      ),
    ).not.toEqual([]);
  },
);
