import * as fc from "fast-check";
import { type Accessor, createSignal, type Setter } from "solid-js";
import { expect, test } from "vite-plus/test";
import { assertProperty } from "../../../tests/support/properties.ts";
import { type FakeClock, fakeClock } from "#/spec/fake-clock.ts";
import { createInterval, type IntervalReturn } from "#/src/index.ts";
import { mount, unmount } from "#/tests/support/browser-harness.ts";
import { witnessed } from "#/tests/support/dom.ts";
import { command, flushCommand, type Tick } from "#/tests/support/model.ts";
import { replaced } from "#/tests/support/replace.ts";

test("on the browser's clock it calls again and again until it is stopped", async () => {
  const ticks: string[] = [];
  const control: string[] = [];
  const stopped = mount(() => createInterval(() => ticks.push("tick"), 1));
  const running = mount(() => createInterval(() => control.push("control"), 5));

  stopped.start();
  await witnessed(ticks, (seen) => seen.length > 2, "three ticks");
  stopped.stop();
  const before = ticks.length;
  running.start();
  await witnessed(control, (seen) => seen.length > 2, "three ticks of another interval");
  expect(ticks).toHaveLength(before);
});

type Model = Tick<boolean> & { left: number; period: Tick<number>; calls: number };

type Real = IntervalReturn & {
  active: Accessor<boolean>;
  setPeriod: Setter<number>;
  clock: FakeClock;
  heard: { calls: number };
};

function waitsAsTheModel(model: Model, real: Real): void {
  expect(real.clock.waits(), "what waits").toEqual(model.left === 0 ? [] : [model.left]);
  expect(real.heard.calls, "calls").toBe(model.calls);
  expect(real.active(), "active").toBe(model.committed);
}

function run(model: Model, runs: boolean): void {
  if (runs && model.left === 0) model.left = model.period.committed;
  if (!runs) model.left = 0;
  model.staged = runs;
}

const commands = [
  fc.constant(
    command<Model, Real>("start", (model, real) => {
      real.start();
      run(model, true);
      waitsAsTheModel(model, real);
    }),
  ),
  fc.constant(
    command<Model, Real>("stop", (model, real) => {
      real.stop();
      run(model, false);
      waitsAsTheModel(model, real);
    }),
  ),
  fc.constant(
    command<Model, Real>("toggle", (model, real) => {
      real.toggle();
      run(model, model.left === 0);
      waitsAsTheModel(model, real);
    }),
  ),
  fc.integer({ min: 1, max: 4 }).map((period) =>
    command<Model, Real>(`the interval becomes ${period}`, (model, real) => {
      real.setPeriod(period);
      model.period.staged = period;
      waitsAsTheModel(model, real);
    }),
  ),
  fc.integer({ min: 1, max: 9 }).map((ms) =>
    command<Model, Real>(`${ms} ms pass`, (model, real) => {
      real.clock.advance(ms);
      for (let passed = 0; passed < ms && model.left > 0; passed += 1) {
        model.left -= 1;
        if (model.left > 0) continue;
        model.calls += 1;
        model.left = model.period.committed;
      }
      waitsAsTheModel(model, real);
    }),
  ),
  fc.constant(
    flushCommand<Model, Real>((model, real) => {
      const { period } = model;
      if (period.staged !== period.committed && model.left > 0) model.left = period.staged;
      period.committed = period.staged;
      waitsAsTheModel(model, real);
    }),
  ),
];

test("for every generated sequence of commands, waits, changes of the interval and flushes, it agrees with a model of what waits, its calls and active", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.boolean(),
      fc.commands(commands, { maxCommands: 30, size: "medium" }),
      (autoInvoke, sequence) => {
        const clock = fakeClock(replaced);
        try {
          const heard = { calls: 0 };
          const [period, setPeriod] = createSignal(2);
          const interval = mount(() =>
            createInterval(
              () => {
                heard.calls += 1;
              },
              period,
              { autoInvoke },
            ),
          );
          const model: Model = {
            staged: autoInvoke,
            committed: autoInvoke,
            left: autoInvoke ? 2 : 0,
            period: { staged: 2, committed: 2 },
            calls: 0,
          };
          fc.modelRun(() => ({ model, real: { ...interval, setPeriod, clock, heard } }), sequence);
        } finally {
          unmount();
          clock.restore();
        }
      },
    ),
  );
});
