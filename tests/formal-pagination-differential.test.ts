import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import type { givesFocusAway } from "#/packages/core/src/pagination-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { paginationSuccessors } from "#/tests/support/formal-pagination-successors.ts";

const model = formalModels.pagination;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes Pagination and reaches 204 states: a page of its own or the app's, up to three pages, the controls on or off, where focus sits and the edge control that was pressed",
  { tags: ["rule:restated-model-pagination-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(204);
  },
);

test(
  "the pagination model takes, from each state it reaches, the steps that the kernel in packages/core/src/pagination-states.ts gives for a press, a page the app writes, a change of the pages, a switch and a move of focus",
  { tags: ["rule:restated-model-pagination-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, paginationSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the pagination model when a control that ends keeps no focus for the active page, and the model disagrees with a kernel that takes focus from the app",
  { tags: ["rule:restated-model-pagination-tied"] },
  async () => {
    const gives = 'focus = edge \\/ (focus = "nowhere" /\\ owed = edge)';
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(gives);
    const broken = await runTlc(model, {
      source: source.replace(gives, 'focus = "nowhere" /\\ owed = edge'),
    });
    const takes: typeof givesFocusAway = ({ ended }) => ended;

    expect(broken.rule).toBe("aFocusedEdgeThatEndsGivesItsFocusToTheActivePage");
    expect(
      disagreementsOf(await graph(), model, (vars) => paginationSuccessors(vars, takes)),
    ).not.toEqual([]);
  },
);
