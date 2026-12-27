import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { type isLocked, valuesAfter } from "#/packages/core/src/group-values-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { groupValuesSuccessors } from "#/tests/support/formal-group-values-successors.ts";

const model = formalModels.groupValues;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes GroupValues and reaches 360 states: five lists of values the group keeps, those the app gives or none, four rules, the box ticked or not, and a look owed or not",
  { tags: ["rule:restated-model-group-values-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(360);
  },
);

test(
  "the group values model takes, from each state it reaches, the steps that the kernel in packages/core/src/group-values-states.ts gives for a press, a value of the app, a change of the rules and a look",
  { tags: ["rule:restated-model-group-values-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, groupValuesSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the group values model when a full group takes one more value, and the model disagrees with a kernel that takes it or leaves its box enabled",
  { tags: ["rule:restated-model-group-values-tied"] },
  async () => {
    const full = 'IF rule = "readOnly" \\/ IsFull(list, item) THEN list';
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(full);
    const broken = await runTlc(model, {
      source: source.replace(full, 'IF rule = "readOnly" THEN list'),
    });
    const takesMore: typeof valuesAfter = (values, item, rules) =>
      valuesAfter(values, item, { ...rules, maxSelectedValues: undefined });
    const neverLocks: typeof isLocked = (_values, _item, { disabled }) => disabled;

    expect(broken.rule).toBe("aPressNeverGoesOverTheLimit");
    for (const kernel of [{ after: takesMore }, { locked: neverLocks }]) {
      expect(
        disagreementsOf(await graph(), model, (vars) => groupValuesSuccessors(vars, kernel)),
      ).not.toEqual([]);
    }
  },
);
