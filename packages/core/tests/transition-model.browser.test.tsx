import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { modelGraph, pathBetween, varsOf } from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";

const { Transition } = (await import("#/dist/index.js")) as typeof Library;

const model = formalModels.transition;
const lengths = { enter: 100, exit: 60, enterDelay: 30, exitDelay: 40 } as const;

type Waiting = { readonly length: number | "frame"; readonly run: () => void };

const waiting = new Map<number, Waiting>();
let ids = 0;

function waitFor(length: Waiting["length"], run: () => void): number {
  ids += 1;
  waiting.set(ids, { length, run });
  return ids;
}

const forget = (id: number) => void waiting.delete(id);

beforeEach(() => {
  vi.stubGlobal("requestAnimationFrame", (run: () => void) => waitFor("frame", run));
  vi.stubGlobal("cancelAnimationFrame", forget);
  vi.stubGlobal("setTimeout", (run: () => void, length = 0) => waitFor(length, run));
  vi.stubGlobal("clearTimeout", forget);
});

afterEach(() => {
  vi.unstubAllGlobals();
  waiting.clear();
});

function runTheOneWaiting() {
  const [first, ...others] = waiting;
  expect(others, "one wait at a time").toEqual([]);
  if (first === undefined) throw new Error("the Transition waits for nothing.");
  waiting.delete(first[0]);
  first[1].run();
  flush();
}

function mountedTransition() {
  const [shown, setShown] = createSignal(false);
  const [enterInstant, setEnterInstant] = createSignal(false);
  const [exitInstant, setExitInstant] = createSignal(false);
  const [delayed, setDelayed] = createSignal(false);
  const calls: string[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Transition
        mounted={shown()}
        duration={enterInstant() ? 0 : lengths.enter}
        exitDuration={exitInstant() ? 0 : lengths.exit}
        enterDelay={delayed() ? lengths.enterDelay : undefined}
        exitDelay={delayed() ? lengths.exitDelay : undefined}
        onEnter={() => calls.push("onEnter")}
        onEntered={() => calls.push("onEntered")}
        onExit={() => calls.push("onExit")}
        onExited={() => calls.push("onExited")}
      >
        {(style) => <p style={style()}>Content</p>}
      </Transition>
    ),
    host,
  );
  flush();
  const now = (change: () => unknown) => () => {
    change();
    flush();
  };
  const steps: Record<string, () => void> = {
    toggle: now(() => setShown((value) => !value)),
    toggleEnterInstant: now(() => setEnterInstant((value) => !value)),
    toggleExitInstant: now(() => setExitInstant((value) => !value)),
    toggleDelayed: now(() => setDelayed((value) => !value)),
    delayEnds: runTheOneWaiting,
    firstFrame: runTheOneWaiting,
    secondFrame: runTheOneWaiting,
    durationEnds: runTheOneWaiting,
  };
  const seen = () => {
    const child = host.querySelector("p");
    return {
      child:
        child === null
          ? "absent"
          : { opacity: child.style.opacity, duration: child.style.transitionDuration },
      waits: [...waiting.values()].map(({ length }) => length),
      calls: [...calls],
    };
  };
  return async (edges: readonly GraphEdge[]) => {
    for (const { action } of edges) {
      calls.length = 0;
      if (action === "settleAtOnce") {
        await Promise.resolve();
        flush();
      } else {
        steps[action]();
      }
    }
    const shows = seen();
    calls.length = 0;
    dispose();
    await Promise.resolve();
    host.remove();
    return { shows, afterItLeft: { waits: waiting.size, calls: [...calls] } };
  };
}

function expectedIn(vars: Vars) {
  const mounted = booleanIn(vars.mounted, model);
  const delayed = booleanIn(vars.delayed, model);
  const enter = booleanIn(vars.enterInstant, model) ? 0 : lengths.enter;
  const exit = booleanIn(vars.exitInstant, model) ? 0 : lengths.exit;
  const duration = mounted ? enter : exit;
  const phase = stringIn(vars.phase, model);
  const shown = duration === 0 && !delayed ? (mounted ? "entered" : "exited") : phase;
  const length = ["pre-entering", "entering", "entered"].includes(shown) ? enter : exit;
  const opacity = shown === "entered" || shown === "entering" ? "1" : "0";
  const waits: Record<string, (number | "frame")[]> = {
    rest: [],
    "at-once": [],
    delay: [mounted ? lengths.enterDelay : lengths.exitDelay],
    "first-frame": ["frame"],
    "second-frame": ["frame"],
    running: [duration],
  };
  return {
    child:
      shown === "exited"
        ? "absent"
        : length === 0
          ? { opacity: "", duration: "" }
          : { opacity, duration: `${length}ms` },
    waits: waits[stringIn(vars.stage, model)],
    calls: vars.calls,
  };
}

test(
  "a Transition takes every step of its model from every state: the child and its styles, the one wait, and the handlers it calls, and one that leaves the page there waits for nothing and calls nothing",
  { tags: ["rule:restated-model-transition-tied"], timeout: 60_000 },
  async () => {
    const graph = await modelGraph(model);
    expect(graph.initial).toHaveLength(1);
    const [start] = graph.initial;
    let taken = 0;
    for (const from of graph.states.keys()) {
      const path = pathBetween(graph, start.id, from);
      for (const edge of graph.out.get(from) ?? []) {
        const take = mountedTransition();
        const trail = [...path, edge].map(({ action }) => action).join(", ");
        expect(await take([...path, edge]), trail).toEqual({
          shows: expectedIn(varsOf(graph, edge.to)),
          afterItLeft: { waits: 0, calls: [] },
        });
        taken += 1;
      }
    }
    expect(taken).toBe([...graph.out.values()].flat().length);
  },
);
