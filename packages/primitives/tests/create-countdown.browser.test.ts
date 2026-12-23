import * as fc from "fast-check";
import { createEffect, createSignal, type Setter } from "solid-js";
import { expect, test } from "vite-plus/test";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  keyOf,
  numberIn,
  stringIn,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { type CountdownOptions, type CountdownReturn, createCountdown } from "#/src/index.ts";
import { flush, mount, unmount, watch } from "#/tests/support/browser-harness.ts";
import { type ClockByHand, clockByHand } from "#/tests/support/clock.ts";
import { command, flushCommand, type Tick } from "#/tests/support/model.ts";
import { modelGraph, varsOf } from "#/tests/support/model-graph.ts";

const newYear = Date.parse("2026-01-01T00:00:00Z");

function counted(options: CountdownOptions, clock = clockByHand(newYear)) {
  const calls: string[] = [];
  const countdown = mount(() =>
    createCountdown({
      ...options,
      onTick: (count) => {
        calls.push(`tick ${count}`);
        options.onTick?.(count);
      },
      onComplete: () => {
        calls.push("complete");
        options.onComplete?.();
      },
    }),
  );
  flush();
  const passes = (ms: number) => {
    const end = clock.now() + ms;
    for (let due = clock.dueAt(); due !== undefined && due <= end; due = clock.dueAt()) {
      clock.pass(due - clock.now());
      clock.fire();
      flush();
    }
    clock.pass(end - clock.now());
  };
  const read = () => [countdown.count(), countdown.running()];
  return { ...countdown, calls, clock, passes, read };
}

test("onComplete that starts it again counts countStart once more, and the next run ticks", () => {
  const loop: { start: () => void } = { start: () => undefined };
  const countdown = counted({
    countStart: 2000,
    autoStart: true,
    onComplete: () => loop.start(),
  });
  loop.start = countdown.start;

  countdown.passes(3000);
  expect(countdown.read()).toEqual([1000, true]);
  expect(countdown.calls).toEqual(["tick 1000", "tick 0", "complete", "tick 1000"]);
});

test("onTick that stops it keeps the count, sets no timer, and a later start goes on", () => {
  const held: { stop: () => void } = { stop: () => undefined };
  const countdown = counted({ countStart: 3000, autoStart: true, onTick: () => held.stop() });
  held.stop = countdown.stop;

  countdown.passes(1000);
  expect(countdown.read()).toEqual([2000, false]);
  expect(countdown.clock.dueAt()).toBeUndefined();
  countdown.start();
  flush();
  expect(countdown.clock.dueAt()).toBe(countdown.clock.now() + 1000);
});

test("a stop and a start in one tick plan the next tick a whole interval from the start", () => {
  const countdown = counted({ countStart: 5000, autoStart: true });

  countdown.passes(1500);
  countdown.stop();
  countdown.start();
  flush();
  expect(countdown.read()).toEqual([3500, true]);
  countdown.passes(999);
  expect(countdown.calls).toEqual(["tick 4000"]);
  countdown.passes(1);
  expect(countdown.calls).toEqual(["tick 4000", "tick 2500"]);
});

test("a date and a countStart that change together start from the new countStart", () => {
  const [options, setOptions] = createSignal<{ date?: number; from?: number }>({
    date: newYear + 30_000,
  });
  const countdown = counted({
    targetDate: () => options().date,
    countStart: () => options().from,
  });

  expect(countdown.read()).toEqual([30_000, true]);
  setOptions({ from: 8000 });
  flush();
  expect(countdown.read()).toEqual([8000, false]);
});

test("an option that recomputes to an equal date or number keeps the run and its timer", () => {
  const [version, setVersion] = createSignal(0);
  const countdown = counted({
    targetDate: () => {
      version();
      return new Date(newYear + 5000);
    },
  });
  const due = countdown.clock.dueAt();

  countdown.clock.pass(400);
  setVersion(1);
  flush();
  expect(countdown.clock.dueAt()).toBe(due);
  expect(countdown.calls).toEqual([]);
});

test("a countStart that changes while a tick is overdue leaves its timer as it was", () => {
  const [from, setFrom] = createSignal(5000);
  const countdown = counted({ countStart: from, autoStart: true });
  const due = countdown.clock.dueAt();

  countdown.clock.pass(1300);
  setFrom(8000);
  flush();
  expect(countdown.clock.dueAt()).toBe(due);
});

test("a tick after the clock was set back plans the next one", () => {
  const countdown = counted({ countStart: 5000, autoStart: true });
  const due = countdown.clock.dueAt();

  countdown.clock.pass(-400);
  countdown.clock.fire();
  flush();
  expect(countdown.calls).toEqual(["tick 5000"]);
  expect(countdown.clock.dueAt()).toBe(due);
});

test("a stop in the first run of an effect created before it comes after its start by itself", () => {
  const clock = clockByHand(newYear);
  const page: { countdown?: CountdownReturn } = {};
  const countdown = mount(() => {
    createEffect(
      () => undefined,
      () => page.countdown?.stop(),
    );
    page.countdown = createCountdown({ countStart: 3000, autoStart: true });
    return page.countdown;
  });
  flush();
  expect([countdown.count(), countdown.running()]).toEqual([3000, false]);
  expect(clock.dueAt()).toBeUndefined();
});

test("a longer interval than a timer can hold is cut to the longest one, so it never fires at once", () => {
  const countdown = counted({ countStart: 1e12, interval: 1e11, autoStart: true });

  expect(countdown.clock.dueAt()).toBe(newYear + 2_147_483_647);
});

test("after its owner is disposed it holds no timer, and a command does nothing", () => {
  const countdown = counted({ countStart: 3000, autoStart: true });

  expect(countdown.clock.dueAt()).toBe(newYear + 1000);
  unmount();
  expect(countdown.clock.dueAt()).toBeUndefined();
  countdown.reset();
  countdown.start();
  expect(countdown.clock.dueAt()).toBeUndefined();
  expect(countdown.calls).toEqual([]);
});

test("formatted is one value while the count stays, and running changes once a run", () => {
  const clock = clockByHand(newYear);
  const { countdown, seen } = mount(() => {
    const created = createCountdown({ countStart: 2000, autoStart: true });
    return { countdown: created, seen: watch(created.running) };
  });
  flush();
  clock.pass(1000);
  clock.fire();
  flush();
  expect(countdown.formatted()).toBe(countdown.formatted());
  clock.pass(1000);
  clock.fire();
  flush();
  expect(seen).toEqual([false, true, false]);
});

type Model = Tick<{ count: number; running: boolean; end: number; done: boolean }> & {
  from: { staged: number; committed: number };
  completions: number;
};
type Real = {
  countdown: ReturnType<typeof counted>;
  setFrom: Setter<number>;
};

const oneSecond = 1000;

function ended(model: Model): void {
  if (!model.staged.done) model.completions += 1;
  model.staged = { ...model.staged, count: 0, running: false, done: true };
}

const wholeSeconds = fc.integer({ min: 0, max: 4 }).map((seconds) => seconds * oneSecond);

const commands = [
  fc.constant(
    command<Model, Real>("start()", (model, { countdown }) => {
      countdown.start();
      if (model.staged.running) return;
      const count = model.staged.count || model.from.committed;
      if (count === 0) ended(model);
      else {
        model.staged = { count, running: true, end: countdown.clock.now() + count, done: false };
      }
    }),
  ),
  fc.constant(
    command<Model, Real>("stop()", (model, { countdown }) => {
      countdown.stop();
      if (!model.staged.running) return;
      const count = model.staged.end - countdown.clock.now();
      model.staged = { ...model.staged, count, running: false };
    }),
  ),
  fc.constant(
    command<Model, Real>("reset()", (model, { countdown }) => {
      countdown.reset();
      model.staged = { ...model.staged, count: model.from.committed, running: false };
    }),
  ),
  wholeSeconds.map((from) =>
    command<Model, Real>(`the consumer sets countStart to ${from}`, (model, { setFrom }) => {
      setFrom(from);
      model.from.staged = from;
    }),
  ),
  fc.integer({ min: 1, max: 3 }).map((seconds) =>
    command<Model, Real>(`${seconds} s pass`, (model, { countdown }) => {
      const changed = model.from.staged !== model.from.committed;
      countdown.passes(0);
      flush();
      model.from.committed = model.from.staged;
      if (changed && !model.staged.running) model.staged.count = model.from.committed;
      countdown.passes(seconds * oneSecond);
      if (!model.staged.running) return;
      const count = model.staged.end - countdown.clock.now();
      if (count <= 0) ended(model);
      else model.staged = { ...model.staged, count };
    }),
  ),
  fc.constant(
    flushCommand<Model, Real>((model, { countdown }) => {
      if (model.from.staged !== model.from.committed) {
        model.from.committed = model.from.staged;
        if (!model.staged.running) {
          model.staged = { ...model.staged, count: model.from.committed };
          model.committed = model.staged;
        }
      }
      expect(countdown.read()).toEqual([model.committed.count, model.committed.running]);
      expect(countdown.calls.filter((call) => call === "complete")).toHaveLength(model.completions);
    }),
  ),
];

test("for every generated sequence of commands, seconds that pass and changes of countStart, it agrees with a model of the time left", async (context) => {
  await assertProperty(
    context,
    fc.property(
      wholeSeconds,
      fc.commands(commands, { maxCommands: 30, size: "medium" }),
      (initial, sequence) => {
        const clock = clockByHand(newYear);
        const [from, setFrom] = createSignal(initial);
        const countdown = counted({ countStart: from }, clock);
        const first = { count: initial, running: false, end: 0, done: false };
        const model: Model = {
          staged: first,
          committed: first,
          from: { staged: initial, committed: initial },
          completions: 0,
        };
        fc.modelRun(() => ({ model, real: { countdown, setFrom } }), sequence);
        unmount();
        clock.restore();
      },
    ),
  );
});

const graph = await modelGraph(formalModels.countdown);
const inTheReplay = "the countdown replay";
const noDate = -1;
const invalidDate = -2;

function dateOf(target: number): number | string | undefined {
  if (target === noDate) return undefined;
  return target === invalidDate ? "not a date" : newYear + target * oneSecond;
}

function runKeyOf({ running, end, origin, due }: Vars): string {
  return keyOf({ running, end, origin, due });
}

function modelled(start: Vars, clock: ClockByHand) {
  const [date, setDate] = createSignal(dateOf(numberIn(start.target, inTheReplay)));
  const [from, setFrom] = createSignal(numberIn(start.from, inTheReplay) * oneSecond);
  const [interval, setInterval] = createSignal(numberIn(start.interval, inTheReplay) * oneSecond);
  const calls: string[] = [];
  const page: { countdown?: CountdownReturn; armed: number } = { armed: 0 };
  const shown = (): CountdownReturn => {
    if (page.countdown === undefined) throw new Error("the page does not show it yet.");
    return page.countdown;
  };
  const targets: Readonly<Record<string, number>> = {
    none: noDate,
    invalid: invalidDate,
    2: 2,
    5: 5,
  };
  const steps: Readonly<Record<string, (value: string) => void>> = {
    mount: () => {
      page.countdown = mount(() =>
        createCountdown({
          targetDate: date,
          countStart: from,
          interval,
          autoStart: booleanIn(start.auto, inTheReplay),
          onTick: () => calls.push("onTick"),
          onComplete: () => calls.push("onComplete"),
        }),
      );
    },
    wait: () => clock.pass(oneSecond),
    tick: () => clock.fire(),
    start: () => shown().start(),
    stop: () => shown().stop(),
    reset: () => shown().reset(),
    target: (value) => setDate(dateOf(targets[value])),
    from: (value) => setFrom(Number(value) * oneSecond),
    interval: (value) => setInterval(Number(value) * oneSecond),
  };
  return (edge: GraphEdge): string[] => {
    const [name, value] = edge.label.split("_");
    const step = steps[name];
    if (step === undefined) throw new Error(`the page takes no step ${edge.label}.`);
    calls.length = 0;
    step(value);
    flush();
    const to = varsOf(graph, edge.to);
    if (name === "tick" || runKeyOf(varsOf(graph, edge.from)) !== runKeyOf(to)) {
      page.armed = clock.now();
    }
    const running = booleanIn(to.running, inTheReplay);
    const due = newYear + numberIn(to.due, inTheReplay) * oneSecond;
    const expected = {
      count: numberIn(to.count, inTheReplay) * oneSecond,
      running,
      calls: callsIn[stringIn(to.called, inTheReplay)],
      due: running ? Math.max(due, page.armed) : null,
    };
    const got = {
      count: shown().count(),
      running: shown().running(),
      calls,
      due: clock.dueAt() ?? null,
    };
    return JSON.stringify(got) === JSON.stringify(expected)
      ? []
      : [
          `from ${keyOf(varsOf(graph, edge.from))}, ${edge.label}: got ${JSON.stringify(got)}, the model says ${JSON.stringify(expected)}`,
        ];
  };
}

const callsIn: Readonly<Record<string, readonly string[]>> = {
  none: [],
  onTick: ["onTick"],
  onComplete: ["onComplete"],
  onTickThenOnComplete: ["onTick", "onComplete"],
};

function pathsFrom(start: string): ReadonlyMap<string, readonly GraphEdge[]> {
  const paths = new Map<string, readonly GraphEdge[]>([[start, []]]);
  for (const [id, path] of paths) {
    for (const edge of graph.out.get(id) ?? []) {
      if (!paths.has(edge.to)) paths.set(edge.to, [...path, edge]);
    }
  }
  return paths;
}

test(
  "every step the countdown model takes gives the count, the callbacks and the next tick it says, on a clock moved by hand",
  { tags: ["rule:restated-model-countdown-tied"] },
  () => {
    const left = new Map([...graph.out].map(([id, edges]) => [id, [...edges]]));
    const total = [...graph.out.values()].flat().length;
    const taken = new Set<GraphEdge>();
    const wrong: string[] = [];
    for (const start of graph.initial) {
      for (const [id, path] of pathsFrom(start.id)) {
        while ((left.get(id) ?? []).length > 0) {
          const clock = clockByHand(newYear);
          const take = modelled(start.vars, clock);
          for (const edge of path) take(edge);
          for (let at = id, edge = left.get(at)?.pop(); edge !== undefined;) {
            wrong.push(...take(edge));
            taken.add(edge);
            at = edge.to;
            edge = left.get(at)?.pop();
          }
          unmount();
          clock.restore();
        }
      }
    }
    expect(wrong.slice(0, 5)).toEqual([]);
    expect(total).toBeGreaterThan(0);
    expect(taken.size).toBe(total);
  },
);
