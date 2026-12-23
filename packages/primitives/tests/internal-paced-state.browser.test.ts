import { createEffect, createMemo, createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createPacedState, createPacedValue } from "#/src/internal-paced-state.ts";
import { flush, mount, watch } from "#/tests/support/browser-harness.ts";
import { heldClock } from "#/tests/support/clock.ts";

test("a leading change shows in the same flush as the source, so no reader sees one without the other", () => {
  const pass = heldClock();
  const [source, setSource] = createSignal("a");
  const seen = mount(() => {
    const shown = createPacedValue(source, "throttle", { wait: 100, leading: true });
    return watch(() => `${source()}${shown.get()}`);
  });

  setSource("b");
  flush();
  setSource("c");
  flush();
  pass(100);
  expect(seen).toEqual(["aa", "bb", "cb", "cc"]);
});

test("a source that changes before the effects of its owner run is followed", () => {
  const pass = heldClock();
  const [source, setSource] = createSignal("a");
  const change = () => {
    setSource("b");
  };
  const shown = mount(() => {
    createEffect(() => undefined, change);
    return createPacedValue(source, "debouncedValue", { wait: 100 });
  });

  expect(shown.get()).toBe("a");
  pass(100);
  expect(shown.get()).toBe("b");
});

test("a source that gives the value it already gave is no change", () => {
  const pass = heldClock();
  const [source, setSource] = createSignal({ text: "a" });
  const shown = mount(() => createPacedValue(() => source().text, "debouncedValue", { wait: 100 }));

  setSource({ text: "b" });
  pass(60);
  setSource({ text: "b" });
  pass(40);
  expect(shown.get()).toBe("b");
});

test("a source that waits for data starts at the data and is followed from there", async () => {
  const pass = heldClock();
  const [id, setId] = createSignal(1);
  const { shown, seen } = mount(() => {
    const data = createMemo(async () => `data ${id()}`);
    const paced = createPacedValue(data, "debouncedValue", { wait: 100 });
    const read: string[] = [];
    createEffect(paced.get, (value) => {
      read.push(value);
    });
    return { shown: paced, seen: () => [...read] };
  });
  await Promise.resolve();
  flush();
  expect(seen()).toEqual(["data 1"]);

  setId(2);
  flush();
  await Promise.resolve();
  await Promise.resolve();
  flush();
  expect(shown.get()).toBe("data 1");
  pass(100);
  expect(seen()).toEqual(["data 1", "data 2"]);
});

test("a state's request that is a function gets the value as it is when it takes effect", () => {
  const pass = heldClock();
  const [value, setValue] = mount(() =>
    createPacedState("a", "debouncedValue", { wait: 100, leading: true }),
  );

  setValue((current) => `${current}1`);
  setValue((current) => `${current}2`);
  flush();
  expect(value()).toBe("a1");
  pass(100);
  expect(value()).toBe("a12");
});
