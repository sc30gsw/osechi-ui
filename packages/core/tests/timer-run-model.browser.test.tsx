import { createRoot, createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { type ClockByHand, clockByHand } from "../../primitives/tests/support/clock.ts";
import { modelGraph, varsOf } from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge, GraphState } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  keyOf,
  numberIn,
  stringIn,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";

const { createTimer } = (await import("#/dist/index.js")) as typeof Library;

const graph = await modelGraph(formalModels.timerRun);
const where = "the timer replay";
const newYear = Date.parse("2026-01-01T00:00:00Z");
const oneSecond = 1000;
const noTarget = -1;

const targetOf = (target: number) => (target === noTarget ? undefined : target * oneSecond);

const callsIn: Readonly<Record<string, readonly string[]>> = {
  none: [],
  onTick: ["onTick"],
  onComplete: ["onComplete"],
  onTickThenOnComplete: ["onTick", "onComplete"],
};

function modelledTimer(start: Vars, clock: ClockByHand) {
  const [countdown, setCountdown] = createSignal(booleanIn(start.countdown, where));
  const [startMs, setStartMs] = createSignal(numberIn(start.start, where) * oneSecond);
  const [targetMs, setTargetMs] = createSignal(targetOf(numberIn(start.target, where)));
  const [interval, setInterval] = createSignal(numberIn(start.interval, where) * oneSecond);
  const calls: string[] = [];
  const page: { timer?: Library.TimerController; dispose: () => void } = {
    dispose: () => undefined,
  };
  const timer = (): Library.TimerController => {
    if (page.timer === undefined) throw new Error("the page does not show it yet.");
    return page.timer;
  };
  const mount = () => {
    page.dispose = createRoot((dispose) => {
      page.timer = createTimer({
        countdown,
        startMs,
        targetMs,
        interval,
        autoStart: booleanIn(start.auto, where),
        onTick: () => calls.push("onTick"),
        onComplete: () => calls.push("onComplete"),
      });
      return dispose;
    });
  };
  const presses: Readonly<Record<string, () => void>> = {
    start: () => timer().start(),
    pause: () => timer().pause(),
    reset: () => timer().reset(),
    restart: () => timer().restart(),
  };
  const steps: Readonly<Record<string, (value: string) => void>> = {
    mount,
    wait: () => clock.pass(oneSecond),
    tick: () => clock.fire(),
    press: (name) => presses[name]?.(),
    countdown: () => setCountdown((held) => !held),
    start: (value) => setStartMs(Number(value) * oneSecond),
    target: (value) => setTargetMs(value === "none" ? undefined : Number(value) * oneSecond),
    interval: (value) => setInterval(Number(value) * oneSecond),
  };
  return {
    dispose: () => page.dispose(),
    take: (edge: GraphEdge): string[] => {
      const [name, value] = edge.label.split("_");
      const step = steps[name];
      if (step === undefined) throw new Error(`the page takes no step ${edge.label}.`);
      calls.length = 0;
      step(value);
      flush();
      const to = varsOf(graph, edge.to);
      const phase = stringIn(to.phase, where);
      const due = newYear + numberIn(to.due, where) * oneSecond;
      const expected = {
        shown: numberIn(to.shown, where) * oneSecond,
        running: phase === "running",
        paused: phase === "paused",
        calls: callsIn[stringIn(to.called, where)],
        due: phase === "running" ? due : null,
      };
      const got = {
        shown: timer().value().totalMs,
        running: timer().running(),
        paused: timer().paused(),
        calls,
        due: clock.dueAt() ?? null,
      };
      return JSON.stringify(got) === JSON.stringify(expected)
        ? []
        : [
            `from ${keyOf(varsOf(graph, edge.from))}, ${edge.label}: got ${JSON.stringify(got)}, the model says ${JSON.stringify(expected)}`,
          ];
    },
  };
}

type Route = { start: GraphState; path: readonly GraphEdge[] };

function shortestRoutes(): ReadonlyMap<string, Route> {
  const routes = new Map<string, Route>(
    graph.initial.map((start) => [start.id, { start, path: [] }]),
  );
  for (const [id, { start, path }] of routes) {
    for (const edge of graph.out.get(id) ?? []) {
      if (!routes.has(edge.to)) routes.set(edge.to, { start, path: [...path, edge] });
    }
  }
  return routes;
}

const routes = shortestRoutes();

test("the timer replay reaches every state of the model", () => {
  expect(graph.states.size).toBeGreaterThan(0);
  expect(routes.size).toBe(graph.states.size);
});

for (const start of graph.initial) {
  test(
    `every step the timer model takes gives the time, the callbacks and the next tick it says, on a clock moved by hand, for the states nearest to ${keyOf(start.vars)}`,
    { tags: ["rule:restated-model-timer-run-tied"] },
    () => {
      const nearest = [...routes].filter(([, route]) => route.start === start);
      const left = new Map(nearest.map(([id]) => [id, [...(graph.out.get(id) ?? [])]]));
      const wrong: string[] = [];
      for (const [id, { path }] of nearest) {
        while ((left.get(id) ?? []).length > 0) {
          const clock = clockByHand(newYear);
          const page = modelledTimer(start.vars, clock);
          for (const edge of path) page.take(edge);
          for (let at = id, edge = left.get(at)?.pop(); edge !== undefined;) {
            wrong.push(...page.take(edge));
            at = edge.to;
            edge = left.get(at)?.pop();
          }
          page.dispose();
          clock.restore();
        }
      }
      expect(wrong.slice(0, 5)).toEqual([]);
      expect([...left.values()].flat()).toEqual([]);
    },
  );
}
