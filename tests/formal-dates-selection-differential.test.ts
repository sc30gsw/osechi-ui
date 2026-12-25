import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { selectionAfter } from "#/packages/dates/src/internal-selection.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { datesSelectionSuccessors } from "#/tests/support/formal-dates-selection-successors.ts";

const model = formalModels.datesSelection;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes DatesSelection and reaches 692 states: a picker of each type over three periods, with allowDeselect and allowSingleDateInRange on and off, holding its own value or one the app holds",
  { tags: ["rule:restated-model-dates-selection-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(692);
  },
);

test(
  "the dates selection model takes, from each state it reaches, the steps that the kernel in packages/dates/src/internal-selection.ts gives for a pick, a hover, a leave, a preset, a value from outside and a change of type",
  { tags: ["rule:restated-model-dates-selection-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, datesSelectionSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the dates selection model when a second pick is asked for as it came, and the model disagrees with a kernel that keeps the hover of a range that has no start or has an end",
  { tags: ["rule:restated-model-dates-selection-tied"] },
  async () => {
    const ordered = "    [] date < PickedStart -> <<date, PickedStart>>\n";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(ordered);
    const broken = await runTlc(model, { source: source.replace(ordered, "") });
    const keepsHover = (vars: Parameters<typeof datesSelectionSuccessors>[0]) =>
      datesSelectionSuccessors(vars, (selection, event, rules) =>
        event.kind === "receive"
          ? { selection: { ...selection, selected: event.selected } }
          : selectionAfter(selection, event, rules),
      );

    expect(broken.rule).toBe("anAskedRangeIsInOrder");
    expect(disagreementsOf(await graph(), model, keepsHover)).not.toEqual([]);
  },
);
