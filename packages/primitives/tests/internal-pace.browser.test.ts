import {
  type Accessor,
  createEffect,
  createMemo,
  createRoot,
  createSignal,
  onCleanup,
  Show,
} from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge, GraphState } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  keyOf,
  numberIn,
  stringIn,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";
import {
  createDebouncedCallback,
  createDebouncedValue,
  createThrottledCallback,
} from "#/src/index.ts";
import { createPace } from "#/src/internal-pace.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { heldClock } from "#/tests/support/clock.ts";
import { modelGraph, reachedFrom, varsOf } from "#/tests/support/model-graph.ts";

const paceModel = await modelGraph(formalModels.pace);
const where = "the pace replay";
const wait = 7;
const limitOf = (vars: Vars) => numberIn(vars.limit, where) * 1_000;
const thrown = "the callback throws";

type Held = { readonly length: number; readonly run: () => void };

const timers = new Map<number, Held>();

function holdTimers(): void {
  const ids = { last: 0 };
  vi.stubGlobal("setTimeout", (run: () => void, length: number) => {
    ids.last += 1;
    timers.set(ids.last, { length, run });
    return ids.last;
  });
  vi.stubGlobal("clearTimeout", (id: number) => void timers.delete(id));
}

afterEach(() => {
  vi.unstubAllGlobals();
  timers.clear();
});

function endTimer(length: number): void {
  const found = [...timers].find(([, timer]) => timer.length === length);
  if (found === undefined) throw new Error(`no timer of ${length} ms is held.`);
  timers.delete(found[0]);
  found[1].run();
}

type Driven = {
  readonly call: (value: number) => void;
  readonly flush?: () => void;
  readonly cancel?: () => void;
  readonly report?: () => void;
};

function drivenHook(start: Vars) {
  const [leading, setLeading] = createSignal(booleanIn(start.leading, where));
  const calls = { sent: 0, ran: [] as number[], throws: false };
  const callback = (value: number) => {
    calls.ran.push(value);
    if (calls.throws) throw new Error(thrown);
  };
  const hooks: Record<string, () => Driven> = {
    debouncedCall: () => {
      const debounced = createDebouncedCallback(callback, {
        delay: wait,
        leading,
        maxWait: () => (limitOf(start) === 0 ? undefined : limitOf(start)),
        flushOnUnmount: () => booleanIn(start.flushes, where),
      });
      return { call: debounced, flush: debounced.flush, cancel: debounced.cancel };
    },
    debouncedValue: () => {
      const [source, setSource] = createSignal(0);
      const [value, , handlers] = createDebouncedValue(source, wait, { leading });
      const shown = { last: 0 };
      const report = () => {
        flush();
        if (value() !== shown.last) calls.ran.push(value());
        shown.last = value();
      };
      return {
        call: (next) => {
          setSource(next);
          report();
        },
        flush: () => {
          handlers.flush();
          report();
        },
        cancel: () => {
          handlers.cancel();
          report();
        },
        report,
      };
    },
    throttle: () => ({ call: createThrottledCallback(callback, wait) }),
  };
  const driven = mount(hooks[stringIn(start.pacing, where)]);
  const callNow = () => {
    calls.sent += 1;
    driven.call(calls.sent);
  };
  const throwing = (run: () => void) => () => {
    calls.throws = true;
    expect(run).toThrow(thrown);
    calls.throws = false;
  };
  const endQuiet = () => {
    endTimer(wait);
    driven.report?.();
  };
  const steps: Readonly<Record<string, () => void | Promise<void>>> = {
    call: callNow,
    callThatThrows: throwing(callNow),
    tick: () => undefined,
    quietEnds: endQuiet,
    quietEndsAndThrows: throwing(endQuiet),
    limitEnds: () => endTimer(limitOf(start)),
    flush: () => driven.flush?.(),
    cancel: () => driven.cancel?.(),
    switchLeading: () => {
      setLeading((now) => !now);
    },
    leave: async () => {
      unmount();
      await Promise.resolve();
    },
  };
  return async ({ label }: GraphEdge) => {
    calls.ran.length = 0;
    await steps[label]();
    flush();
    return {
      ran: calls.ran.map((value) => (value === calls.sent ? "the last call" : "an older call")),
      timers: [...timers.values()].map(({ length }) => length).toSorted((a, b) => a - b),
    };
  };
}

function expected(to: Vars) {
  const isOn = (timer: Vars[string]) => numberIn(timer, where) >= 0;
  return {
    ran: booleanIn(to.ran, where) ? ["the last call"] : [],
    timers: [...(isOn(to.quietIn) ? [wait] : []), ...(isOn(to.limitIn) ? [limitOf(to)] : [])],
  };
}

const takeable = (start: GraphState, id: string) =>
  (paceModel.out.get(id) ?? []).filter(
    ({ label }) => start.vars.pacing !== "debouncedValue" || label !== "callThatThrows",
  );

function nextWalk(start: GraphState, from: string, taken: ReadonlySet<GraphEdge>): GraphEdge[] {
  const paths = new Map<string, GraphEdge[]>([[from, []]]);
  for (const [id, path] of paths) {
    for (const edge of takeable(start, id)) {
      if (!taken.has(edge)) return [...path, edge];
      if (!paths.has(edge.to)) paths.set(edge.to, [...path, edge]);
    }
  }
  return [];
}

async function walkFrom(start: GraphState, taken: Set<GraphEdge>): Promise<string[]> {
  const take = drivenHook(start.vars);
  const at = { id: start.id };
  const wrong: string[] = [];
  for (
    let walk = nextWalk(start, at.id, taken);
    walk.length > 0;
    walk = nextWalk(start, at.id, taken)
  ) {
    for (const edge of walk) {
      const to = varsOf(paceModel, edge.to);
      const got = await take(edge);
      if (JSON.stringify(got) !== JSON.stringify(expected(to))) {
        wrong.push(
          `${edge.label} from ${keyOf(varsOf(paceModel, at.id))} gave ${JSON.stringify(got)}`,
        );
      }
      taken.add(edge);
      at.id = edge.to;
    }
  }
  unmount();
  timers.clear();
  return wrong;
}

for (const pacing of ["debouncedCall", "debouncedValue", "throttle"]) {
  test(
    `every step the pace model takes for ${pacing}: the hook runs the last call when the model runs one, and holds the timers the model holds`,
    { tags: ["rule:restated-model-pace-tied"] },
    async () => {
      holdTimers();
      const starts = paceModel.initial.filter(({ vars }) => vars.pacing === pacing);
      expect(starts).not.toEqual([]);
      const taken = new Set<GraphEdge>();
      const wrong: string[] = [];
      for (const start of starts) {
        while (nextWalk(start, start.id, taken).length > 0) {
          wrong.push(...(await walkFrom(start, taken)));
        }
      }
      const steps = starts.flatMap((start) =>
        reachedFrom(paceModel, start.id).flatMap((id) => takeable(start, id)),
      );
      expect(wrong.slice(0, 3)).toEqual([]);
      expect(taken.size).toBe(new Set(steps).size);
    },
  );
}

function pacedCalls(options: Partial<Parameters<typeof createPace>[1]> = {}) {
  const ran: string[] = [];
  const pace = mount(() => createPace("debouncedCall", { wait: 100, ...options }));
  return { ran, call: (name: string) => pace.call(() => ran.push(name)), pace };
}

test("a wait is read when it starts, so a change of it leaves the one that runs as it is", () => {
  const pass = heldClock();
  const [wait, setWait] = createSignal(100);
  const { ran, call } = pacedCalls({ wait });

  call("first");
  setWait(300);
  pass(100);
  expect(ran).toEqual(["first"]);
  call("second");
  pass(299);
  expect(ran).toEqual(["first"]);
  pass(1);
  expect(ran).toEqual(["first", "second"]);
});

test("a limit that is taken away or set while a call waits applies from the next call", () => {
  const pass = heldClock();
  const [maxWait, setMaxWait] = createSignal<number | undefined>(undefined);
  const { ran, call } = pacedCalls({ maxWait });

  call("first");
  setMaxWait(50);
  pass(60);
  expect(ran).toEqual([]);
  call("second");
  pass(50);
  expect(ran).toEqual(["second"]);
});

test("a call that a leading run makes waits its turn, and one timer ends its wait", () => {
  const pass = heldClock();
  const ran: string[] = [];
  const pace = mount(() => createPace("throttle", { wait: 100 }));

  pace.call(() => {
    ran.push("outer");
    pace.call(() => ran.push("inner"));
  });
  expect(ran).toEqual(["outer"]);
  pass(99);
  expect(ran).toEqual(["outer"]);
  pass(1);
  expect(ran).toEqual(["outer", "inner"]);
  pass(100);
  expect(vi.getTimerCount()).toBe(0);
});

test("a run made as the owner goes away comes once the code that disposed it returns, and a call it makes does nothing", async () => {
  const pass = heldClock();
  const ran: string[] = [];
  const [told, setTold] = createSignal("nothing");
  const pace = mount(() => createPace("debouncedCall", { wait: 100, flushOnDispose: true }));

  pace.call(() => {
    ran.push("last");
    setTold("last");
    pace.call(() => ran.push("after"));
  });
  unmount();
  expect(ran).toEqual([]);
  await Promise.resolve();
  pass(100);
  expect([ran, told()]).toEqual([["last"], "last"]);
  expect(vi.getTimerCount()).toBe(0);
});

test("a run at once in an effect of the caller reads a signal without a diagnostic", () => {
  heldClock();
  const [name] = createSignal("read");
  const ran: string[] = [];
  mount(() => {
    const pace = createPace("throttle", { wait: 100 });
    createEffect(
      () => undefined,
      () => pace.call(() => ran.push(name())),
    );
  });

  expect(ran).toEqual(["read"]);
});

test("a child that goes away flushes the call that waits, and one that goes with its owner does not", () => {
  heldClock();
  const ran: string[] = [];
  const saveWithAChild = () => {
    const save = createDebouncedCallback((name: string) => void ran.push(name), 100);
    const disposeChild = createRoot((dispose) => {
      onCleanup(save.flush);
      return dispose;
    });
    return { save, disposeChild };
  };

  const first = mount(saveWithAChild);
  first.save("the child goes");
  flush();
  first.disposeChild();
  flush();
  expect([ran, first.save.isPending()]).toEqual([["the child goes"], false]);

  mount(saveWithAChild).save("the owner goes");
  unmount();
  expect(ran).toEqual(["the child goes"]);
});

test("a flush in a cleanup beside the call does nothing when the computation that made both runs again", () => {
  heldClock();
  const ran: string[] = [];
  const [page, setPage] = createSignal(1);
  const save = mount(() =>
    createMemo(() => {
      const made = createDebouncedCallback((name: string) => void ran.push(name), 100);
      onCleanup(made.flush);
      return { made, page: page() };
    }),
  );

  save().made("waits");
  setPage(2);
  flush();
  expect([ran, save().page]).toEqual([[], 2]);
});

test("a child of a Show that hides may flush in a cleanup, though the options come from what it showed", async () => {
  heldClock();
  const ran: string[] = [];
  const [shown, setShown] = createSignal<{ delay: number; flushes: boolean } | undefined>({
    delay: 100,
    flushes: true,
  });
  const made: { save?: (name: string) => void } = {};
  mount(() =>
    createMemo(() =>
      Show({
        get when() {
          return shown();
        },
        children: (item: Accessor<{ delay: number; flushes: boolean }>) => {
          const save = createDebouncedCallback((name: string) => void ran.push(name), {
            delay: () => item().delay,
            leading: () => item().delay === 0,
            flushOnUnmount: () => item().flushes,
          });
          onCleanup(() => save("late"));
          onCleanup(save.flush);
          made.save = save;
          return "shown";
        },
      }),
    ),
  );

  made.save?.("waits");
  setShown(undefined);
  flush();
  expect(ran).toEqual([]);
  await Promise.resolve();
  expect(ran).toEqual(["waits"]);
});

test("flushOnUnmount has the value given by the handler that hides the hook", async () => {
  heldClock();
  const ran: string[] = [];
  for (const keep of [false, true]) {
    const [open, setOpen] = createSignal(true);
    const [flushes, setFlushes] = createSignal(!keep);
    const made: { save?: (name: string) => void } = {};
    mount(() =>
      createMemo(() => {
        if (!open()) return;
        made.save = createDebouncedCallback((name: string) => void ran.push(name), {
          delay: 100,
          flushOnUnmount: flushes,
        });
      }),
    );

    made.save?.(keep ? "turned on" : "turned off");
    setFlushes(keep);
    setOpen(false);
    flush();
    await Promise.resolve();
  }
  expect(ran).toEqual(["turned on"]);
});
