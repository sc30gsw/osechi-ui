import { expect, test } from "vite-plus/test";
import { dateInputAfter } from "#/packages/dates/src/internal-date-input-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph } from "#/scripts/formal/tlc.ts";
import { dateInputSuccessors } from "#/tests/support/formal-date-input-successors.ts";

const model = "formal/date-input/DateInput.tla.ts";

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "the date input model takes, from each state it reaches, the steps that the kernel in packages/dates/src/internal-date-input-states.ts gives for an opening, a text, a choice, a clear, a blur, a dismissal and a value from elsewhere",
  { tags: ["rule:restated-model-date-input-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, dateInputSuccessors)).toEqual([]);
  },
);

test(
  "the date input model disagrees with a kernel that keeps a text beside a value from elsewhere",
  { tags: ["rule:restated-model-date-input-tied"] },
  async () => {
    const keepsTheText = (vars: Parameters<typeof dateInputSuccessors>[0]) =>
      dateInputSuccessors(vars, { after: dateInputAfter, beside: (typed) => typed });

    expect(disagreementsOf(await graph(), model, keepsTheText)).not.toEqual([]);
  },
);
