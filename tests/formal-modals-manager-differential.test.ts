import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { modalsManagerSuccessors } from "#/tests/support/formal-modals-manager-successors.ts";

const model = formalModels.modalsManager;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes ModalsManager and reaches 139 states: three modals that open and close, with a close's handlers running or none, and the handlers the last step called",
  { tags: ["rule:restated-model-modals-manager-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(139);
  },
);

test(
  "the modals manager model takes, from each state it reaches, the open modals, the one shown and the handlers called that the kernel in packages/modals/src/internal-order.ts gives for an open, a close, a close of all, and a handler that ends or throws",
  { tags: ["rule:restated-model-modals-manager-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, modalsManagerSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the modals manager model when a close asked by a handler calls handlers too",
  { tags: ["rule:restated-model-modals-manager-tied"] },
  async () => {
    const callsNone = "     /\\ Become(Without(modals, close))\n     /\\ called' = <<>>";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(callsNone);
    const broken = await runTlc(model, {
      source: source.replace(
        callsNone,
        "     /\\ Become(Without(modals, close))\n     /\\ called' = CalledBy(close)",
      ),
    });

    expect(broken.rule).toBeDefined();
  },
);
