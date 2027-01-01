import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { booleanIn, recordIn, stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";
import { modelGraph, shortestRoutes, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge, GraphState } from "../../../scripts/formal/state-graph.ts";
import { clockByHand, pageVisibility, undoButton } from "#/tests/support/undo-button.tsx";

const graph = await modelGraph("formal/undo-button/UndoButton.tla.ts");
const where = "the undo replay";
const duration = 1_000_000;

function modelledButton(vars: Vars, passes: (ms: number) => void) {
  const [disabled, setDisabled] = createSignal(false);
  const undo = undoButton({
    once: booleanIn(vars.once, where),
    undoDuration: booleanIn(vars.hasAnEnd, where) ? duration : Infinity,
    get disabled() {
      return disabled();
    },
  });
  const steps: Readonly<Record<string, () => void | Promise<void>>> = {
    press: undo.press,
    aMomentPasses: () => passes(300),
    timeIsUp: () => {
      if (undo.phase() === "undoable") passes(duration);
    },
    labelRests: () => passes(2000),
    pointerComes: undo.pointerComes,
    pointerLeaves: undo.pointerLeaves,
    focusComes: undo.focusComes,
    focusLeaves: undo.focusLeaves,
    pageHides: () => pageVisibility("hidden"),
    pageShows: () => pageVisibility("visible"),
    appDisables: () => {
      setDisabled(true);
      flush();
      setDisabled(false);
      flush();
    },
    leavesThePage: undo.dispose,
  };
  return { ...undo, steps };
}

function answersIn(calls: readonly string[]): boolean {
  return calls.every((call, at) => (call === "act") === (at % 2 === 0));
}

async function takesTheStep(
  start: GraphState,
  steps: readonly GraphEdge[],
  passes: (ms: number) => void,
) {
  const button = modelledButton(start.vars, passes);
  for (const { label } of steps) await button.steps[label]?.();
  const { state, isOnThePage } = varsOf(graph, steps.at(-1)?.to ?? start.id);
  const { phase, holds } = recordIn(state, where);
  const walked = steps.map(({ label }) => label).join(", ");
  const calls = [...button.calls];
  const shown = [button.phase(), button.isCounting()];
  if (booleanIn(isOnThePage, where)) button.dispose();
  await pageVisibility("visible");
  expect(answersIn(calls), walked).toBe(true);
  expect(calls.length % 2, walked).toBe(phase === "undoable" ? 1 : 0);
  if (!booleanIn(isOnThePage, where)) return;
  expect(shown, walked).toEqual([
    stringIn(phase, where),
    booleanIn(start.vars.hasAnEnd, where) &&
      phase === "undoable" &&
      !Object.values(recordIn(holds, where)).includes(true),
  ]);
}

test.each(
  graph.initial.map(
    (start) =>
      [booleanIn(start.vars.once, where), booleanIn(start.vars.hasAnEnd, where), start] as const,
  ),
)(
  "with once %s and an end %s a button takes every step of the undo model: what it shows, whether its time runs and the calls it makes are the model's",
  async (_once, _hasAnEnd, first) => {
    const passes = clockByHand();
    const routes = [...shortestRoutes({ ...graph, initial: [first] })].flatMap(([from, { path }]) =>
      (graph.out.get(from) ?? []).map((edge) => [...path, edge]),
    );
    for (const steps of routes) await takesTheStep(first, steps, passes);
    expect(routes.length).toBeGreaterThan(300);
  },
);
