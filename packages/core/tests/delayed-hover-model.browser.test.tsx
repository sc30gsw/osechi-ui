import { createRoot, createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import {
  modelGraph,
  pathBetween,
  reachedFrom,
  varsOf,
} from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import { booleanIn, stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";

const { createDelayedHover } = (await import("#/dist/index.js")) as typeof Library;

const graph = await modelGraph(formalModels.delayedHover);
const where = "the delayed hover replay";
const delay = 100;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
});

afterEach(() => {
  vi.useRealTimers();
});

function modelledHover(start: Vars) {
  const called: string[] = [];
  const delayOf = (delays: Vars[string]) => (booleanIn(delays, where) ? delay : 0);
  const [openDelay, setOpenDelay] = createSignal(delayOf(start.openDelays));
  const [closeDelay, setCloseDelay] = createSignal(delayOf(start.closeDelays));
  const { hover, dispose } = createRoot((dispose) => ({
    dispose,
    hover: createDelayedHover({
      open: () => called.push("open"),
      close: () => called.push("close"),
      openDelay,
      closeDelay,
    }),
  }));
  const switched = (held: number) => delay - held;
  const steps: Readonly<Record<string, () => void>> = {
    askOpen: hover.openDropdown,
    askClose: hover.closeDropdown,
    delayEnds: () => vi.advanceTimersByTime(delay),
    switchOpenDelay: () => setOpenDelay(switched),
    switchCloseDelay: () => setCloseDelay(switched),
    leave: dispose,
  };
  return {
    take: (label: string) => {
      const step = steps[label];
      if (step === undefined) throw new Error(`the hook takes no step ${label}.`);
      called.length = 0;
      step();
      flush();
      return [...called];
    },
    [Symbol.dispose]: dispose,
  };
}

function callsOf(vars: Vars): string[] {
  const called = stringIn(vars.called, where);
  return called === "none" ? [] : [called];
}

for (const start of graph.initial) {
  const { openDelays, closeDelays } = start.vars;
  test(
    `every step the delayed hover model takes with openDelay ${booleanIn(openDelays, where)} and closeDelay ${booleanIn(closeDelays, where)} at the start calls what the model says, and leaves a timer only while a call waits`,
    { tags: ["rule:restated-model-delayed-hover-tied"] },
    () => {
      for (const from of reachedFrom(graph, start.id)) {
        const path = pathBetween(graph, start.id, from);
        for (const edge of graph.out.get(from) ?? []) {
          using hover = modelledHover(start.vars);
          for (const { label } of path) hover.take(label);
          const steps = [...path, edge].map(({ label }) => label).join(", ");
          const after = varsOf(graph, edge.to);
          expect(hover.take(edge.label), steps).toEqual(callsOf(after));
          expect(vi.getTimerCount(), `${steps}: timers`).toBe(
            stringIn(after.waiting, where) === "none" ? 0 : 1,
          );
        }
      }
    },
  );
}
