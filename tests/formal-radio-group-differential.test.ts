import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import {
  radioCardsSuccessors,
  radioGroupSuccessors,
} from "#/tests/support/formal-radio-group-successors.ts";

const graphs = new Map<string, Promise<StateGraph>>();
const graphOf = (model: Parameters<typeof checkedGraph>[0]) => {
  const graph = graphs.get(model) ?? checkedGraph(model);
  graphs.set(model, graph);
  return graph;
};

test(
  "TLC passes RadioGroup and RadioCards, and reaches 210 states of a group, 60 at rest and 150 that owe a look, and 80 of its cards",
  { tags: ["rule:tla-model-specification"] },
  async () => {
    expect((await graphOf(formalModels.radioGroup)).states.size).toBe(210);
    expect((await graphOf(formalModels.radioCards)).states.size).toBe(80);
  },
);

test(
  "the radio group model takes, from each state it reaches, the steps that the kernel in packages/core/src/radio-group-states.ts gives for a press, a value of the app, a change of the rules and a look",
  { tags: ["rule:tla-model-specification"] },
  async () => {
    const model = formalModels.radioGroup;
    expect(disagreementsOf(await graphOf(model), model, radioGroupSuccessors)).toEqual([]);
  },
);

test(
  "the radio cards model takes, from each state it reaches, the steps that the kernels in packages/core/src/radio-group-states.ts and packages/core/src/roving-step.ts give for Tab, an arrow key, a value of the app and a card that is disabled or enabled",
  { tags: ["rule:tla-model-specification"] },
  async () => {
    const model = formalModels.radioCards;
    expect(disagreementsOf(await graphOf(model), model, radioCardsSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the radio group model when a read-only group takes a press, and the model disagrees with a kernel that does",
  { tags: ["rule:tla-model-specification"] },
  async () => {
    const model = formalModels.radioGroup;
    const readOnly = 'IF rule = "readOnly" THEN value ELSE item';
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(readOnly);
    const broken = await runTlc(model, { source: source.replace(readOnly, "item") });

    expect(broken.rule).toBe("aReadOnlyGroupKeepsItsValue");
    expect(
      disagreementsOf(await graphOf(model), model, (vars) =>
        radioGroupSuccessors(vars, { asked: (item) => item }),
      ),
    ).not.toEqual([]);
  },
);

test(
  "TLC refuses the radio cards model when the tab stop is always the first card, and the model disagrees with a kernel that says so",
  { tags: ["rule:tla-model-specification"] },
  async () => {
    const model = formalModels.radioCards;
    const stop = "Stop == IF value \\in Enabled THEN value ELSE FirstEnabled";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(stop);
    const broken = await runTlc(model, { source: source.replace(stop, "Stop == FirstEnabled") });

    expect(broken.rule).toBe("theChosenCardIsTheTabStop");
    expect(
      disagreementsOf(await graphOf(model), model, (vars) =>
        radioCardsSuccessors(vars, {
          stop: (cards) => cards.find(({ disabled }) => !disabled),
        }),
      ),
    ).not.toEqual([]);
  },
);
