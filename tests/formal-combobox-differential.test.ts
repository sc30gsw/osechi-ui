import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { nextIndex } from "#/packages/core/src/combobox-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { comboboxSuccessors } from "#/tests/support/formal-combobox-successors.ts";

const model = formalModels.combobox;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes Combobox and reaches 2700 states: a field or a button over no options or three, each enabled or disabled, with and without an active one and a loop, with the open state, the option its store counts, marks and names, and an update of the index that waits",
  { tags: ["rule:restated-model-combobox-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(2700);
  },
);

test(
  "the Combobox model takes, from each state it reaches, the steps that the kernel in packages/core/src/combobox-states.ts gives for a key, the app and an update of the index",
  { tags: ["rule:restated-model-combobox-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, comboboxSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the Combobox model when a disabled option can be selected, and the model disagrees with a kernel that never loops",
  { tags: ["rule:restated-model-combobox-tied"] },
  async () => {
    const marks = "Marks(place) == Wrapped(place) \\in On";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(marks);
    const broken = await runTlc(model, {
      source: source.replace(marks, "Marks(place) == Wrapped(place) \\in Listed"),
    });

    expect(broken.rule).toBe("theSelectedOptionIsEnabled");
    expect(
      disagreementsOf(await graph(), model, (vars) =>
        comboboxSuccessors(vars, {
          nextIndex: (from, options) => nextIndex(from, options, false),
        }),
      ),
    ).not.toEqual([]);
  },
);
