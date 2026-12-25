import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { type FormalModel, formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import {
  maskEditKernel,
  maskEditSuccessors,
  maskHistorySuccessors,
} from "#/tests/support/formal-mask-successors.ts";

const { maskEdit, maskHistory } = formalModels;

const checked = new Map<FormalModel, Promise<StateGraph>>();

function graphOf(model: FormalModel): Promise<StateGraph> {
  const graph = checked.get(model) ?? checkedGraph(model);
  checked.set(model, graph);
  return graph;
}

async function ruleBrokenBy(model: FormalModel, right: string, wrong: string) {
  const source = readFileSync(join(repositoryRoot, model), "utf8");
  expect(source).toContain(right);
  return (await runTlc(model, { source: source.replace(right, wrong) })).rule;
}

test(
  "TLC passes MaskEdit and reaches 105 states: each value of two characters at most, with each caret and each selection in a mask of a literal, a slot, a literal and a slot",
  { tags: ["rule:restated-model-mask-tied"] },
  async () => {
    expect((await graphOf(maskEdit)).states.size).toBe(105);
  },
);

test(
  "TLC passes MaskHistory and reaches 185 states: each value of two characters at most, with two changes to undo or redo, with focus or not and with autoClear or not",
  { tags: ["rule:restated-model-mask-tied"] },
  async () => {
    expect((await graphOf(maskHistory)).states.size).toBe(185);
  },
);

test(
  "the mask edit model takes, from each state it reaches, the steps that the kernel in packages/primitives/src/internal-mask-decisions.ts gives for a key, a paste, a cut, an erasing, an arrow and a click",
  { tags: ["rule:restated-model-mask-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(maskEdit), maskEdit, maskEditSuccessors)).toEqual([]);
  },
);

test(
  "the mask history model takes, from each state it reaches, the steps that the kernel in packages/primitives/src/internal-mask-decisions.ts gives for an edit, an undo, a redo, a focus, a blur and a reset",
  { tags: ["rule:restated-model-mask-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(maskHistory), maskHistory, maskHistorySuccessors)).toEqual(
      [],
    );
  },
);

test(
  "TLC refuses the mask edit model when Backspace stops at a literal and the history model when an edit keeps what was undone, and each model disagrees with a kernel that does so",
  { tags: ["rule:restated-model-mask-tied"] },
  async () => {
    const stuck = (vars: Parameters<typeof maskEditSuccessors>[0]) =>
      maskEditSuccessors(vars, {
        ...maskEditKernel,
        erasedBackward: (view, selection) =>
          view.slots[selection.end - 1]?.kind === "literal" && selection.start === selection.end
            ? undefined
            : maskEditKernel.erasedBackward(view, selection),
      });
    const keepsUndone = (vars: Parameters<typeof maskHistorySuccessors>[0]) =>
      maskHistorySuccessors(vars, {
        editedField: (field, edit, caret) => ({
          caret,
          field: {
            ...field,
            raw: edit.before + edit.after,
            undo: [...field.undo, { raw: field.raw, caret }],
          },
        }),
      });

    expect(
      await ruleBrokenBy(
        maskEdit,
        "  IF TokensTo(start) = {}\n",
        "  IF TokensTo(start) = {} \\/ ~IsToken(start)\n",
      ),
    ).toBe("backspaceNeverSticksOnALiteral");
    expect(
      await ruleBrokenBy(maskHistory, "THEN redone ELSE <<>>", "THEN redone ELSE redone"),
    ).toBe("aNewEditForgetsWhatWasUndone");
    expect(disagreementsOf(await graphOf(maskEdit), maskEdit, stuck)).not.toEqual([]);
    expect(disagreementsOf(await graphOf(maskHistory), maskHistory, keepsUndone)).not.toEqual([]);
  },
);
