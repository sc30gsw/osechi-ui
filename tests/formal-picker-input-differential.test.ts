import { expect, test } from "vite-plus/test";
import { pickerInputAfter } from "#/packages/dates/src/internal-picker-input-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph } from "#/scripts/formal/tlc.ts";
import { pickerInputSuccessors } from "#/tests/support/formal-picker-input-successors.ts";

const model = "formal/picker-input/PickerInput.tla.ts";

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "the picker input model takes, from each state it reaches, the steps that the kernel in packages/dates/src/internal-picker-input-states.ts gives for an opening, a choice, a submit, a clear, a dismissal and a close",
  { tags: ["rule:restated-model-picker-input-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, pickerInputSuccessors)).toEqual([]);
  },
);

test(
  "the picker input model disagrees with a kernel that leaves half a range at a close",
  { tags: ["rule:restated-model-picker-input-tied"] },
  async () => {
    const leavesHalf = (vars: Parameters<typeof pickerInputSuccessors>[0]) =>
      pickerInputSuccessors(vars, { after: pickerInputAfter, atClose: () => undefined });

    expect(disagreementsOf(await graph(), model, leavesHalf)).not.toEqual([]);
  },
);
