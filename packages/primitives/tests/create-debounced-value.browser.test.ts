import { createEffect, createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createDebouncedValue } from "#/src/index.ts";
import { mount, watch } from "#/tests/support/browser-harness.ts";
import { heldClock } from "#/tests/support/clock.ts";

test("a source that goes back to the value shown before the wait ends tells a reader nothing", () => {
  const pass = heldClock();
  const [source, setSource] = createSignal("a");
  const seen = mount(() => watch(createDebouncedValue(source, 100)[0]));

  setSource("b");
  pass(50);
  setSource("a");
  pass(500);
  expect(seen).toEqual(["a"]);
});

test("a reader can cancel a change from an effect that follows the same source", () => {
  const pass = heldClock();
  const [source, setSource] = createSignal("a");
  const value = mount(() => {
    const [value, cancel] = createDebouncedValue(source, 100);
    createEffect(source, (next) => {
      if (next === "skipped") cancel();
    });
    return value;
  });

  setSource("skipped");
  pass(200);
  expect(value()).toBe("a");
  setSource("b");
  pass(100);
  expect(value()).toBe("b");
});
