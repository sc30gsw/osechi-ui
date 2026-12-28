import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { isFilled, type PinCells } from "#/packages/core/src/pin-input-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { pinInputSuccessors } from "#/tests/support/formal-pin-input-successors.ts";

const model = formalModels.pinInput;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes PinInput and reaches 1325 states: a code the app holds or not, three cells, what they show, the one with the focus, a completed code told or not, and the PinInput on the page or gone",
  { tags: ["rule:restated-model-pin-input-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(1325);
  },
);

test(
  "the pin input model takes, from each state it reaches, the steps that the kernel in packages/core/src/pin-input-states.ts gives for typing, keys, pastes, writes, a reset, a restore and leaving",
  { tags: ["rule:restated-model-pin-input-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, (vars) => pinInputSuccessors(vars))).toEqual([]);
  },
);

test(
  "TLC refuses the pin input model when a replaced code completes again, and the model disagrees with a kernel that lets it",
  { tags: ["rule:restated-model-pin-input-tied"] },
  async () => {
    const once = "completed' = (Full(next) /\\ ~(announced /\\ Full(cells)))";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(once);
    const broken = await runTlc(model, {
      source: source.replace(once, "completed' = Full(next)"),
    });
    const again = (_announced: boolean, _shown: PinCells, next: PinCells) => isFilled(next);

    expect(broken.rule).toBe("aCodeCompletesOnceUntilACellIsEmpty");
    expect(
      disagreementsOf(await graph(), model, (vars) => pinInputSuccessors(vars, again)),
    ).not.toEqual([]);
  },
);
