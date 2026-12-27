import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { dragAfter } from "#/packages/primitives/src/internal-drag-decisions.ts";
import { holdAfter } from "#/packages/primitives/src/internal-hold-repeat-decisions.ts";
import { longPressAfter } from "#/packages/primitives/src/internal-long-press-decisions.ts";
import { disagreementsOf, type Successor } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import type { Vars } from "#/scripts/formal/tla-value.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { type FormalModel, formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import {
  dragSuccessors,
  floatingWindowSuccessors,
  holdRepeatSuccessors,
  longPressSuccessors,
} from "#/tests/support/formal-press-drag-successors.ts";

type Tied = {
  name: string;
  model: FormalModel;
  states: number;
  successors: (vars: Vars) => Successor[];
  brokenModel: { replace: string; with: string; rule: string };
  brokenKernel: (vars: Vars) => Successor[];
};

const tied: readonly Tied[] = [
  {
    name: "long press",
    model: formalModels.longPress,
    states: 80,
    successors: longPressSuccessors,
    brokenModel: {
      replace: "Heard(by) == listed[by] \\/ input = by",
      with: "Heard(by) == listed[by]",
      rule: "theInputThatStartedAPressEndsIt",
    },
    brokenKernel: (vars) =>
      longPressSuccessors(vars, (press, signal, events) =>
        longPressAfter(signal.type === "start" ? { phase: "idle" } : press, signal, events),
      ),
  },
  {
    name: "drag",
    model: formalModels.drag,
    states: 505,
    successors: dragSuccessors,
    brokenModel: {
      replace: '!.first = (phase = "held"),\n                    !.active = TRUE',
      with: "!.first = TRUE,\n                    !.active = TRUE",
      rule: "firstIsToldOnce",
    },
    brokenKernel: (vars) =>
      dragSuccessors(vars, (gesture, signal, rules) =>
        dragAfter(gesture && { ...gesture, locked: undefined }, signal, rules),
      ),
  },
  {
    name: "floating window",
    model: formalModels.floatingWindow,
    states: 2702,
    successors: floatingWindowSuccessors,
    brokenModel: {
      replace: "  /\\ x' = KeptIn(constrained', viewport', size', x)",
      with: "  /\\ x' = x",
      rule: "aConstrainedWindowIsInsideOrShowsItsNearEdge",
    },
    brokenKernel: (vars) => floatingWindowSuccessors(vars, (position) => position),
  },
  {
    name: "hold repeat",
    model: formalModels.holdRepeat,
    states: 30,
    successors: holdRepeatSuccessors,
    brokenModel: {
      replace: 'Ends(IF held THEN <<"onStop">> ELSE <<>>)',
      with: "Ends(<<>>)",
      rule: "everyHoldIsToldItsStop",
    },
    brokenKernel: (vars) =>
      holdRepeatSuccessors(vars, (hold, signal) =>
        holdAfter(signal.kind === "triggered" ? { ...hold, count: 0 } : hold, signal),
      ),
  },
];

const graphs = new Map<string, Promise<StateGraph>>();

function graphOf(model: FormalModel): Promise<StateGraph> {
  const graph = graphs.get(model) ?? checkedGraph(model);
  graphs.set(model, graph);
  return graph;
}

for (const { name, model, states, successors, brokenModel, brokenKernel } of tied) {
  test(
    `TLC passes the ${name} model and reaches ${states} states`,
    { tags: ["rule:restated-model-press-drag-tied"] },
    async () => {
      expect((await graphOf(model)).states.size).toBe(states);
    },
  );

  test(
    `the ${name} model takes, from each state it reaches, the steps that its kernel gives, and not those of a broken kernel`,
    { tags: ["rule:restated-model-press-drag-tied"] },
    async () => {
      const graph = await graphOf(model);
      expect(disagreementsOf(graph, model, successors)).toEqual([]);
      expect(disagreementsOf(graph, model, brokenKernel)).not.toEqual([]);
    },
  );

  test(
    `TLC refuses the ${name} model when ${brokenModel.rule} breaks`,
    { tags: ["rule:restated-model-press-drag-tied"] },
    async () => {
      const source = readFileSync(join(repositoryRoot, model), "utf8");
      expect(source).toContain(brokenModel.replace);
      const broken = await runTlc(model, {
        source: source.replace(brokenModel.replace, brokenModel.with),
      });
      expect(broken.rule).toBe(brokenModel.rule);
    },
  );
}
