import * as fc from "fast-check";
import { createSignal, type Setter } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createDebouncedState } from "#/src/index.ts";
import type { PacedStateRequest } from "#/src/types.ts";
import { flush, mount, unmount, watch } from "#/tests/support/browser-harness.ts";
import { heldClock } from "#/tests/support/clock.ts";
import { command } from "#/tests/support/model.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

test("a function that gives back the value tells a reader nothing", () => {
  const pass = heldClock();
  const { setValue, seen } = mount(() => {
    const [value, setValue] = createDebouncedState("a", 100);
    return { setValue, seen: watch(value) };
  });

  setValue((current) => current);
  pass(100);
  setValue("b");
  pass(100);
  expect(seen).toEqual(["a", "b"]);
});

type Request = { kind: "set" | "add"; by: number };
type Model = {
  now: number;
  value: number;
  leading: boolean;
  quietAt: number;
  waiting: Request | undefined;
};
type Real = {
  value: () => number;
  setValue: (next: PacedStateRequest<number>) => void;
  setLeading: Setter<boolean>;
  pass: (ms: number) => void;
};

function take(model: Model, request: Request | undefined): void {
  model.waiting = undefined;
  if (request === undefined) return;
  model.value = request.kind === "set" ? request.by : model.value + request.by;
}

function expectSame(model: Model, real: Real): void {
  flush();
  expect(real.value(), "the value").toBe(model.value);
}

const asking = (wait: number, request: Request) =>
  command<Model, Real>(`${request.kind} ${request.by}`, (model, real) => {
    real.setValue(request.kind === "set" ? request.by : (current) => current + request.by);
    if (model.leading && model.now >= model.quietAt) take(model, request);
    else model.waiting = request;
    model.quietAt = model.now + wait;
    expectSame(model, real);
  });

const passing = (ms: number) =>
  command<Model, Real>(`${ms} ms pass`, (model, real) => {
    real.pass(ms);
    for (const until = model.now + ms; model.now < until;) {
      model.now += 1;
      if (model.quietAt === model.now) take(model, model.waiting);
    }
    expectSame(model, real);
  });

const leadingAs = (leading: boolean) =>
  command<Model, Real>(`the consumer sets leading to ${leading}`, (model, real) => {
    real.setLeading(leading);
    model.leading = leading;
    expectSame(model, real);
  });

const requests = fc.record({
  kind: fc.constantFrom("set" as const, "add" as const),
  by: fc.integer({ min: -9, max: 9 }),
});

const scenario = fc
  .integer({ min: 1, max: 4 })
  .chain((wait) =>
    fc.tuple(
      fc.constant(wait),
      fc.boolean(),
      fc.commands(
        [
          requests.map((request) => asking(wait, request)),
          fc.integer({ min: 1, max: 5 }).map(passing),
          fc.boolean().map(leadingAs),
        ],
        { maxCommands: 40, size: "medium" },
      ),
    ),
  );

test("for every generated sequence of requests, times that pass and changes of leading, it agrees with a model that counts milliseconds", async (context) => {
  const pass = heldClock();
  await assertProperty(
    context,
    fc.property(scenario, ([wait, leading, sequence]) => {
      const [leads, setLeading] = createSignal(leading);
      const [value, setValue] = mount(() => createDebouncedState(0, wait, { leading: leads }));
      const model: Model = { now: 0, value: 0, leading, quietAt: 0, waiting: undefined };
      fc.modelRun(() => ({ model, real: { value, setValue, setLeading, pass } }), sequence);
      unmount();
    }),
  );
});
