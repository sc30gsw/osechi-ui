import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { rowReachedBy } from "#/packages/data-grid/src/internal-row-focus-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import {
  rowFocusStop,
  rowFocusSuccessors,
} from "#/tests/support/formal-data-grid-row-focus-successors.ts";

const model = formalModels.dataGridRowFocus;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test("TLC passes DataGridRowFocus and reaches 112 states: up to four rows that come and go, the row that had focus last, the one with focus and the tab stop", async () => {
  expect((await graph()).states.size).toBe(112);
});

test("the row focus model starts at the tab stop, and takes from each state it reaches the steps, that the kernel in packages/data-grid/src/internal-row-focus-states.ts gives for a key, a click, a row that comes or goes and another page", async () => {
  const starts = [...(await graph()).states.values()].filter(({ initial }) => initial);

  expect(starts.filter(({ vars }) => vars.tabStop !== rowFocusStop(vars))).toEqual([]);
  expect(disagreementsOf(await graph(), model, rowFocusSuccessors)).toEqual([]);
});

test("TLC refuses the row focus model when the tab stop goes with its row, and the model disagrees with a kernel that never leaves the first row", async () => {
  const settles = "IF last \\in rows THEN last ELSE SmallestOr(rows, None)";
  const source = readFileSync(join(repositoryRoot, model), "utf8");
  expect(source).toContain(settles);
  const broken = await runTlc(model, {
    source: source.replace(settles, "IF last # None THEN last ELSE SmallestOr(rows, None)"),
  });

  expect(broken.rule).toBe("aGridWithRowsHasATabStop");
  expect(
    disagreementsOf(await graph(), model, (vars) =>
      rowFocusSuccessors(vars, { rowReachedBy, tabStopOf: ([first]) => first }),
    ),
  ).not.toEqual([]);
});
