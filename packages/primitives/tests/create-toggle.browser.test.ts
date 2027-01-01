import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { createToggle, type ToggleReturn } from "#/src/index.ts";
import { flush, mount, unmount, watch } from "#/tests/support/browser-harness.ts";
import { command, flushCommand, type Tick } from "#/tests/support/model.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

test("by default it starts at false and each toggle flips it", () => {
  const [value, toggle] = mount(() => createToggle());

  expect(value()).toBe(false);
  toggle();
  flush();
  expect(value()).toBe(true);
  toggle();
  flush();
  expect(value()).toBe(false);
});

test("with three options it starts at the first, advances, and wraps after the last", () => {
  const [value, toggle] = mount(() => createToggle(["a", "b", "c"]));
  const seen: string[] = [value()];

  for (let step = 0; step < 3; step += 1) {
    toggle();
    flush();
    seen.push(value());
  }
  expect(seen).toEqual(["a", "b", "c", "a"]);
});

test("toggle with an option moves to it, and the next toggle continues from there", () => {
  const [value, toggle] = mount(() => createToggle(["a", "b", "c"]));

  toggle("c");
  flush();
  expect(value()).toBe("c");
  toggle();
  flush();
  expect(value()).toBe("a");
});

test("toggle with an updater moves to the option it returns for the current value", () => {
  const [value, toggle] = mount(() => createToggle(["a", "b", "c"]));
  const received: string[] = [];

  toggle((current) => {
    received.push(current);
    return "b";
  });
  flush();
  expect(received).toEqual(["a"]);
  expect(value()).toBe("b");
});

test("a value that is not an option, or the current one, changes nothing", () => {
  const { toggle, seen } = mount(() => {
    const [value, toggle] = createToggle(["a", "b"]);
    return { toggle, seen: watch(value) };
  });

  toggle("z");
  toggle("a");
  flush();
  expect(seen).toEqual(["a"]);
});

test("an option listed twice is found from the current one on, so the current value keeps its place in the cycle", () => {
  const [value, toggle] = mount(() => createToggle(["a", "b", "a", "c"]));
  const seen: string[] = [];

  for (const next of ["b", "a", "a", undefined, "a", undefined]) {
    toggle(next);
    flush();
    seen.push(value());
  }
  expect(seen).toEqual(["b", "a", "a", "c", "a", "b"]);
});

test("each request decides on the value staged by the requests before it in the same tick, so two toggles of two options end where they started", () => {
  const { toggle, seen } = mount(() => {
    const [value, toggle] = createToggle();
    return { toggle, seen: watch(value) };
  });

  toggle();
  toggle();
  flush();
  expect(seen).toEqual([false]);
});

test("a move between options that only Object.is tells apart shows the option moved to", () => {
  const { toggle, seen } = mount(() => {
    const [value, toggle] = createToggle([0, -0, Number.NaN, Number.NaN]);
    return { toggle, seen: watch(value) };
  });

  for (let step = 0; step < 4; step += 1) {
    toggle();
    flush();
  }
  expect(seen).toEqual([0, -0, Number.NaN, 0]);
});

test("toggle(NaN) moves to a NaN option, and 0 and -0 find each other", () => {
  const { toggle, seen } = mount(() => {
    const [value, toggle] = createToggle([-0, 1, Number.NaN]);
    return { toggle, seen: watch(value) };
  });

  for (const next of [Number.NaN, 0]) {
    toggle(next);
    flush();
  }
  expect(seen).toEqual([-0, Number.NaN, -0]);
});

test("the options are read once", () => {
  const options = ["a", "b"];
  const [value, toggle] = mount(() => createToggle(options));

  options.push("c");
  toggle();
  toggle();
  flush();
  expect(value()).toBe("a");
});

test("with no options its value is undefined and toggle does nothing", () => {
  const [value, toggle] = mount(() => createToggle<string>([]));

  toggle();
  flush();
  expect(value()).toBeUndefined();
});

type Model = Tick<number> & { options: string[]; received: string[] };
type Real = { primitive: ToggleReturn<string>; received: string[] };

const letters = fc.constantFrom("a", "b", "c", "d", "e");

function moveTo(model: Model, option: string): void {
  const { options, staged } = model;
  const steps = options.findIndex(
    (_, step) => options[(staged + step) % options.length] === option,
  );
  if (steps !== -1) model.staged = (staged + steps) % options.length;
}

const commands = [
  fc.constant(
    command<Model, Real>("toggle()", (model, real) => {
      real.primitive[1]();
      model.staged = (model.staged + 1) % model.options.length;
    }),
  ),
  letters.map((option) =>
    command<Model, Real>(`toggle("${option}")`, (model, real) => {
      real.primitive[1](option);
      moveTo(model, option);
    }),
  ),
  letters.map((option) =>
    command<Model, Real>(`toggle(() => "${option}")`, (model, real) => {
      real.primitive[1]((current) => {
        real.received.push(current);
        return option;
      });
      model.received.push(model.options[model.staged]);
      moveTo(model, option);
      expect(real.received, "the values the updaters received").toEqual(model.received);
    }),
  ),
  fc.constant(
    flushCommand<Model, Real>((model, real) => {
      expect(real.primitive[0](), "the value after the flush").toBe(model.options[model.committed]);
    }),
  ),
];

test("for every generated sequence of toggles and flushes, it agrees with a model of the option it is at", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.array(letters, { minLength: 1, maxLength: 5 }),
      fc.commands(commands, { maxCommands: 30, size: "medium" }),
      (options, sequence) => {
        const received: string[] = [];
        const primitive = mount(() => createToggle<string>(options));
        const model: Model = { options, staged: 0, committed: 0, received: [] };
        fc.modelRun(() => ({ model, real: { primitive, received } }), sequence);
        unmount();
      },
    ),
  );
});

test("with no options a toggle asks no function for the next one", () => {
  const asked: unknown[] = [];
  const [value, toggle] = mount(() => createToggle<string>([]));

  toggle((current) => {
    asked.push(current);
    return "a";
  });
  flush();
  expect([value(), asked]).toEqual([undefined, []]);
});
