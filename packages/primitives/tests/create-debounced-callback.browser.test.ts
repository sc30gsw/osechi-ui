import * as fc from "fast-check";
import { createSignal, type Setter } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createDebouncedCallback, type DebouncedCallback } from "#/src/index.ts";
import { flush, mount, unmount, watch } from "#/tests/support/browser-harness.ts";
import { heldClock } from "#/tests/support/clock.ts";
import { command } from "#/tests/support/model.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

test("a reader of isPending follows it, and a call that comes while one waits tells it nothing", () => {
  const pass = heldClock();
  const { save, seen } = mount(() => {
    const save = createDebouncedCallback(() => undefined, 100);
    return { save, seen: watch(save.isPending) };
  });

  save();
  flush();
  pass(50);
  save();
  pass(100);
  expect(seen).toEqual([false, true, false]);
});

test("a flush in a callback that the end of the delay runs has nothing to run", () => {
  const pass = heldClock();
  const ran: string[] = [];
  const save = mount(() =>
    createDebouncedCallback((name: string) => {
      ran.push(name);
      save.flush();
    }, 100),
  );

  save("once");
  pass(500);
  expect(ran).toEqual(["once"]);
});

type Model = {
  now: number;
  leading: boolean;
  quietAt: number | undefined;
  limitAt: number | undefined;
  waiting: { value: number; dropped: boolean } | undefined;
  ran: number[];
};
type Real = {
  call: DebouncedCallback<[number]>;
  ran: number[];
  setLeading: Setter<boolean>;
  pass: (ms: number) => void;
};
type Times = { delay: number; maxWait: number | undefined };

function settle(model: Model, runs: boolean): void {
  if (runs && model.waiting !== undefined) model.ran.push(model.waiting.value);
  model.quietAt = undefined;
  model.limitAt = undefined;
  model.waiting = undefined;
}

function expectSame(model: Model, real: Real): void {
  flush();
  expect(real.ran, "the calls that ran").toEqual(model.ran);
  expect(real.call.isPending(), "whether a call waits").toBe(model.waiting !== undefined);
}

const callWith = ({ delay, maxWait }: Times, value: number) =>
  command<Model, Real>(`call(${value})`, (model, real) => {
    real.call(value);
    const first = model.quietAt === undefined;
    const dropped = first ? model.leading : (model.waiting?.dropped ?? true);
    if (first && model.leading) model.ran.push(value);
    else model.waiting = { value, dropped };
    model.quietAt = model.now + delay;
    if (maxWait !== undefined) model.limitAt ??= model.now + maxWait;
    expectSame(model, real);
  });

const passing = (ms: number) =>
  command<Model, Real>(`${ms} ms pass`, (model, real) => {
    real.pass(ms);
    for (const until = model.now + ms; model.now < until;) {
      model.now += 1;
      if (model.limitAt === model.now) {
        if (model.waiting === undefined) model.limitAt = undefined;
        else settle(model, true);
      }
      if (model.quietAt === model.now) settle(model, model.waiting?.dropped === false);
    }
    expectSame(model, real);
  });

const ending = (end: "flush" | "cancel") =>
  command<Model, Real>(`${end}()`, (model, real) => {
    real.call[end]();
    settle(model, end === "flush");
    expectSame(model, real);
  });

const leadingAs = (leading: boolean) =>
  command<Model, Real>(`the consumer sets leading to ${leading}`, (model, real) => {
    real.setLeading(leading);
    model.leading = leading;
    expectSame(model, real);
  });

const scenario = fc
  .record({
    delay: fc.constantFrom(2, 4),
    maxWait: fc.constantFrom(undefined, 1, 3, 5),
  })
  .chain((times) =>
    fc.tuple(
      fc.constant(times),
      fc.boolean(),
      fc.commands(
        [
          fc.nat({ max: 99 }).map((value) => callWith(times, value)),
          fc.integer({ min: 1, max: 5 }).map(passing),
          fc.constantFrom("flush" as const, "cancel" as const).map(ending),
          fc.boolean().map(leadingAs),
        ],
        { maxCommands: 40, size: "medium" },
      ),
    ),
  );

test("for every generated sequence of calls, times that pass, flushes, cancels and changes of leading, it agrees with a model that counts milliseconds", async (context) => {
  const pass = heldClock();
  await assertProperty(
    context,
    fc.property(scenario, ([{ delay, maxWait }, first, sequence]) => {
      const [leading, setLeading] = createSignal(first);
      const ran: number[] = [];
      const call = mount(() =>
        createDebouncedCallback((value: number) => void ran.push(value), {
          delay,
          leading,
          maxWait,
        }),
      );
      const model: Model = {
        now: 0,
        leading: first,
        quietAt: undefined,
        limitAt: undefined,
        waiting: undefined,
        ran: [],
      };
      fc.modelRun(() => ({ model, real: { call, ran, setLeading, pass } }), sequence);
      unmount();
    }),
  );
});
