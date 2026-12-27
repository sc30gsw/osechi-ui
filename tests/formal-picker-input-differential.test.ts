import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { pickerInputAfter } from "#/packages/dates/src/internal-picker-input-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { pickerInputSuccessors } from "#/tests/support/formal-picker-input-successors.ts";

const model = formalModels.pickerInput;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes PickerInput and reaches 784 states: a picker input of each type, with and without a draft and closeOnChange, holding its own value and dropdown or ones the app holds",
  { tags: ["rule:restated-model-picker-input-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(784);
  },
);

test(
  "the picker input model takes, from each state it reaches, the steps that the kernel in packages/dates/src/internal-picker-input-states.ts gives for an opening, a choice, a submit, a clear, a dismissal and a close",
  { tags: ["rule:restated-model-picker-input-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, pickerInputSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the picker input model when a close leaves half a range, and the model disagrees with a kernel that leaves it",
  { tags: ["rule:restated-model-picker-input-tied"] },
  async () => {
    const emptied = "LET isEmptied == opened /\\ ~isOpen /\\ IsHalf(dates) IN";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(emptied);
    const broken = await runTlc(model, {
      source: source.replace(emptied, "LET isEmptied == FALSE IN"),
    });
    const leavesHalf = (vars: Parameters<typeof pickerInputSuccessors>[0]) =>
      pickerInputSuccessors(vars, { after: pickerInputAfter, atClose: () => undefined });

    expect(broken.rule).toBe("noHalfRangeIsLeftBehind");
    expect(disagreementsOf(await graph(), model, leavesHalf)).not.toEqual([]);
  },
);
