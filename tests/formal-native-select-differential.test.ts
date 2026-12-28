import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { optionToShow } from "#/packages/core/src/native-select-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { nativeSelectSuccessors } from "#/tests/support/formal-native-select-successors.ts";

const model = formalModels.nativeSelect;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes NativeSelect and reaches 87 states: a value held or not, six lists of options, the option that shows, a look owed or not, and the select on the page or gone",
  { tags: ["rule:restated-model-native-select-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(87);
  },
);

test(
  "the native select model takes, from each state it reaches, the steps that the kernel in packages/core/src/native-select-states.ts gives for a value, a choice, a change of the options, a reset, a look and leaving",
  { tags: ["rule:restated-model-native-select-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, nativeSelectSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the native select model when a dropped value blanks the select, and the model disagrees with a kernel that blanks it",
  { tags: ["rule:restated-model-native-select-tied"] },
  async () => {
    const keeps = 'IF held = "none" THEN now';
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(keeps);
    const broken = await runTlc(model, {
      source: source.replace(keeps, 'IF held = "none" THEN 0'),
    });
    const blanks: typeof optionToShow = (held, options, shown) =>
      held === undefined ? -1 : optionToShow(held, options, shown);

    expect(broken.rule).toBe("aDroppedValueLeavesTheLastChoice");
    expect(
      disagreementsOf(await graph(), model, (vars) => nativeSelectSuccessors(vars, blanks)),
    ).not.toEqual([]);
  },
);
