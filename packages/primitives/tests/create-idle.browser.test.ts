import * as fc from "fast-check";
import { type Accessor, createEffect, createSignal, type Setter } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { assertProperty } from "../../../tests/support/properties.ts";
import { type FakeClock, fakeClock } from "#/spec/fake-clock.ts";
import { createIdle } from "#/src/index.ts";
import { mount, unmount } from "#/tests/support/browser-harness.ts";
import { button, reported } from "#/tests/support/dom.ts";
import { command, flushCommand, type Tick } from "#/tests/support/model.ts";
import { replaced } from "#/tests/support/replace.ts";

test("a real press of a key ends the idle state, which comes back on the browser's clock", async () => {
  button("field").focus();
  const seen: boolean[] = [];
  const idle = mount(() => {
    const value = createIdle(200, { events: ["keydown"], initialState: false });
    createEffect(value, (now) => {
      seen.push(now);
    });
    return value;
  });
  await reported(idle, "the idle state");

  await userEvent.keyboard("a");
  await expect.poll(() => seen).toEqual([false, true, false, true]);
});

type Model = Tick<boolean> & { left: number; timeout: Tick<number> };

type Real = { idle: Accessor<boolean>; setTimeoutLength: Setter<number>; clock: FakeClock };

function waitsAsTheModel(model: Model, real: Real): void {
  expect(real.clock.waits(), "what waits").toEqual(model.left === 0 ? [] : [model.left]);
  expect(real.idle(), "idle").toBe(model.committed);
}

const commands = [
  fc.constant(
    command<Model, Real>("activity", (model, real) => {
      document.dispatchEvent(new Event("mousemove", { bubbles: true }));
      model.left = model.timeout.committed;
      model.staged = false;
      waitsAsTheModel(model, real);
    }),
  ),
  fc.integer({ min: 1, max: 4 }).map((timeout) =>
    command<Model, Real>(`the timeout becomes ${timeout}`, (model, real) => {
      real.setTimeoutLength(timeout);
      model.timeout.staged = timeout;
      waitsAsTheModel(model, real);
    }),
  ),
  fc.integer({ min: 1, max: 5 }).map((ms) =>
    command<Model, Real>(`${ms} ms pass`, (model, real) => {
      real.clock.advance(ms);
      if (model.left > 0 && model.left <= ms) model.staged = true;
      model.left = Math.max(0, model.left - ms);
      waitsAsTheModel(model, real);
    }),
  ),
  fc.constant(
    flushCommand<Model, Real>((model, real) => {
      const { timeout } = model;
      if (timeout.staged !== timeout.committed) model.left = timeout.staged;
      timeout.committed = timeout.staged;
      waitsAsTheModel(model, real);
    }),
  ),
];

test("for every generated sequence of activity, waits, changes of the timeout and flushes, it agrees with a model of what waits and whether the user is idle", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.boolean(),
      fc.commands(commands, { maxCommands: 30, size: "medium" }),
      (initialState, sequence) => {
        const clock = fakeClock(replaced);
        try {
          const [timeout, setTimeoutLength] = createSignal(2);
          const idle = mount(() => createIdle(timeout, { initialState }));
          const model: Model = {
            staged: initialState,
            committed: initialState,
            left: 2,
            timeout: { staged: 2, committed: 2 },
          };
          fc.modelRun(() => ({ model, real: { idle, setTimeoutLength, clock } }), sequence);
        } finally {
          unmount();
          clock.restore();
        }
      },
    ),
  );
});
