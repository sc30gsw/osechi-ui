import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { submitsOn } from "#/packages/core/src/editable-focus-states.ts";
import { cancelled, edited } from "#/packages/core/src/editable-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import {
  editableFocusSuccessors,
  editableValueSuccessors,
} from "#/tests/support/formal-editable-successors.ts";

const { editableValue, editableFocus } = formalModels;

const checked = new Map<string, Promise<StateGraph>>();
const graphOf = (model: typeof editableValue | typeof editableFocus) => {
  const graph = checked.get(model) ?? checkedGraph(model);
  checked.set(model, graph);
  return graph;
};

const brokenBy = async (
  model: typeof editableValue | typeof editableFocus,
  written: string,
  instead: string,
) => {
  const source = readFileSync(join(repositoryRoot, model), "utf8");
  expect(source).toContain(written);
  return (await runTlc(model, { source: source.replace(written, instead) })).rule;
};

test(
  "TLC passes EditableValue and reaches 442 states: two values, a value and an editing state that the component holds or an app takes or refuses, locked or not",
  { tags: ["rule:restated-model-editable-tied"] },
  async () => {
    expect((await graphOf(editableValue)).states.size).toBe(442);
  },
);

test(
  "TLC passes EditableFocus and reaches 456 states: every activationMode and submitMode, locked or not, with and without an element of the app's to focus after the edit",
  { tags: ["rule:restated-model-editable-tied"] },
  async () => {
    expect((await graphOf(editableFocus)).states.size).toBe(456);
  },
);

test(
  "the editable value model takes, from each state it reaches, the steps that the kernel in packages/core/src/editable-states.ts gives for an edit, a submit, a cancel, a write, a write submitted at once, a lock and each change by the app",
  { tags: ["rule:restated-model-editable-tied"] },
  async () => {
    expect(
      disagreementsOf(await graphOf(editableValue), editableValue, (vars) =>
        editableValueSuccessors(vars),
      ),
    ).toEqual([]);
  },
);

test(
  "the editable focus model takes, from each state it reaches, the steps that the kernel in packages/core/src/editable-focus-states.ts gives for a tab, a click, a double click and a key on the preview, a press of each button, a key in the field and leaving it",
  { tags: ["rule:restated-model-editable-tied"] },
  async () => {
    expect(
      disagreementsOf(await graphOf(editableFocus), editableFocus, (vars) =>
        editableFocusSuccessors(vars),
      ),
    ).toEqual([]);
  },
);

test(
  "TLC refuses a cancel that keeps what was typed and a blur that submits in every mode, and the models disagree with kernels that do the same or edit a locked value",
  { tags: ["rule:restated-model-editable-tied"] },
  async () => {
    expect(await brokenBy(editableValue, "Kept(shown, start) ELSE shown", "shown ELSE shown")).toBe(
      "aCancelGivesTheStartBackUnlessTheAppRefuses",
    );
    expect(
      await brokenBy(editableFocus, 'submitMode \\in {"both", "blur"} THEN', "TRUE THEN"),
    ).toBe("leavingSubmitsOnlyInItsModes");

    const values = await graphOf(editableValue);
    const disagree = (kernel: Parameters<typeof editableValueSuccessors>[1]) =>
      disagreementsOf(values, editableValue, (vars) => editableValueSuccessors(vars, kernel));
    expect(disagree({ cancelled, edited: (now) => edited(now, false) })).not.toEqual([]);
    expect(
      disagree({
        edited,
        cancelled: (now) => (now.editing ? { editing: false, reverts: now.value } : undefined),
      }),
    ).not.toEqual([]);
    expect(
      disagreementsOf(await graphOf(editableFocus), editableFocus, (vars) =>
        editableFocusSuccessors(vars, {
          submitsOn: (how, mode) => how === "blur" || submitsOn(how, mode),
        }),
      ),
    ).not.toEqual([]);
  },
);
