import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { lookAfter, textToShow } from "#/packages/core/src/held-text-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { heldTextSuccessors } from "#/tests/support/formal-held-text-successors.ts";

const model = formalModels.heldText;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes HeldText and reaches 70 states: an app that hears each edit or the whole text, a text held or not, the text that shows, a composition, two looks owed or not, and the field on the page or gone",
  { tags: ["rule:restated-model-held-text-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(70);
  },
);

test(
  "the held text model takes, from each state it reaches, the steps that the kernel in packages/core/src/held-text-states.ts gives for typing, leaving the field, a composition, a look, a write and leaving the page",
  { tags: ["rule:restated-model-held-text-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, heldTextSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the held text model when a look writes over text being composed, and the model disagrees with a kernel that looks during a composition",
  { tags: ["rule:restated-model-held-text-tied"] },
  async () => {
    const leaves = "shows' = IF composing THEN shows ELSE ToShow";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(leaves);
    const broken = await runTlc(model, { source: source.replaceAll(leaves, "shows' = ToShow") });
    const eager: typeof lookAfter = (heard, state) =>
      lookAfter(heard, { ...state, composing: false });

    expect(broken.rule).toBe("aLookLeavesTextBeingComposed");
    expect(
      disagreementsOf(await graph(), model, (vars) =>
        heldTextSuccessors(vars, { lookAfter: eager, textToShow }),
      ),
    ).not.toEqual([]);
  },
);
