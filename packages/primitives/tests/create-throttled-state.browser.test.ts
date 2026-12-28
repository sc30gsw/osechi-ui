import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { createThrottledState } from "#/src/index.ts";
import type { PacedStateRequest } from "#/src/types.ts";
import { flush, mount, unmount, watch } from "#/tests/support/browser-harness.ts";
import { heldClock } from "#/tests/support/clock.ts";
import { command } from "#/tests/support/model.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

test("a reader is told of the first request and of the last one, and of none between", () => {
  const pass = heldClock();
  const { setValue, seen } = mount(() => {
    const [value, setValue] = createThrottledState(0, 100);
    return { setValue, seen: watch(value) };
  });

  for (const next of [1, 2, 3]) {
    setValue(next);
    pass(10);
  }
  pass(100);
  expect(seen).toEqual([0, 1, 3]);
});

type Request = { kind: "set" | "add"; by: number };
type Model = { now: number; value: number; freeAt: number; waiting: Request | undefined };
type Real = {
  value: () => number;
  setValue: (next: PacedStateRequest<number>) => void;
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
    if (model.now >= model.freeAt) {
      take(model, request);
      model.freeAt = model.now + wait;
    } else {
      model.waiting = request;
    }
    expectSame(model, real);
  });

const passing = (wait: number, ms: number) =>
  command<Model, Real>(`${ms} ms pass`, (model, real) => {
    real.pass(ms);
    for (const until = model.now + ms; model.now < until;) {
      model.now += 1;
      if (model.freeAt === model.now && model.waiting !== undefined) {
        take(model, model.waiting);
        model.freeAt = model.now + wait;
      }
    }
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
      fc.commands(
        [
          requests.map((request) => asking(wait, request)),
          fc.integer({ min: 1, max: 5 }).map((ms) => passing(wait, ms)),
        ],
        { maxCommands: 40, size: "medium" },
      ),
    ),
  );

test("for every generated sequence of requests and times that pass, it agrees with a model that counts milliseconds", async (context) => {
  const pass = heldClock();
  await assertProperty(
    context,
    fc.property(scenario, ([wait, sequence]) => {
      const [value, setValue] = mount(() => createThrottledState(0, wait));
      const model: Model = { now: 0, value: 0, freeAt: 0, waiting: undefined };
      fc.modelRun(() => ({ model, real: { value, setValue, pass } }), sequence);
      unmount();
    }),
  );
});
