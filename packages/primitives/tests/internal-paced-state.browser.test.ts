import { createEffect, createMemo, createRoot, createSignal, onCleanup } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createPacedState, createPacedValue } from "#/src/internal-paced-state.ts";
import { onAPage } from "#/spec/paced.ts";
import { flush, mount, watch } from "#/tests/support/browser-harness.ts";
import { heldClock } from "#/tests/support/clock.ts";

test("a leading change shows in the same flush as the source, so no reader sees one without the other", () => {
  const pass = heldClock();
  const [source, setSource] = createSignal("a");
  const seen = mount(() => {
    const shown = createPacedValue(source, "throttle", { wait: 100 });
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

test("a cancelled change stays hidden while the source gives the same value again", () => {
  const pass = heldClock();
  const [source, setSource] = createSignal({ text: "a" });
  const shown = mount(() =>
    createPacedValue(() => source().text, "debouncedValue", { wait: 100, leading: true }),
  );

  setSource({ text: "b" });
  flush();
  setSource({ text: "c" });
  flush();
  shown.cancel();
  setSource({ text: "c" });
  flush();
  expect(shown.get()).toBe("b");
  pass(100);
  expect(shown.get()).toBe("b");
});

test("a leading change that is undone while the page still loads for it never shows", async () => {
  const [source, setSource] = createSignal("a");
  const answers = { a: Promise.resolve("A"), b: Promise.withResolvers<string>().promise };
  const paced: { cancel?: () => void } = {};
  const page = onAPage({ mount }, () => {
    const loaded = createMemo(() => answers[source() as "a" | "b"]);
    const { get, cancel } = createPacedValue(source, "debouncedValue", {
      wait: 100_000,
      leading: true,
    });
    paced.cancel = cancel;
    return () => `${get()}${loaded()}`;
  });
  await answers.a;
  flush();
  expect(page.text()).toBe("aA");

  setSource("b");
  flush();
  expect(page.text()).toBe("aA");
  setSource("a");
  flush();
  await answers.a;
  flush();
  paced.cancel?.();
  flush();
  expect(page.text()).toBe("aA");
});

test("a memo that reads the value does not run again when the source gives the same value", () => {
  const [source, setSource] = createSignal({ text: "a" });
  const runs = mount(() => {
    const shown = createPacedValue(() => source().text, "throttle", { wait: 100 });
    const seen: string[] = [];
    const read = createMemo(() => void seen.push(shown.get()));
    createEffect(read, () => undefined);
    return () => [...seen];
  });

  for (let again = 0; again < 3; again += 1) {
    setSource({ text: "a" });
    flush();
  }
  expect(runs()).toEqual(["a"]);
});

test("an accessor that builds an object at each read has not changed until its source has", () => {
  const pass = heldClock();
  const [source, setSource] = createSignal(1);
  const { throttled, debounced, told } = mount(() => {
    const rows = () => [source()];
    const debounced = createPacedValue(rows, "debouncedValue", { wait: 100 });
    return {
      throttled: createPacedValue(rows, "throttle", { wait: 100 }),
      debounced,
      told: watch(debounced.get),
    };
  });

  pass(50);
  setSource(2);
  flush();
  expect([throttled.get(), debounced.get()]).toEqual([[2], [1]]);
  pass(500);
  expect(told).toEqual([[1], [2]]);
});

test("an accessor that builds an object at each read tells a reader once of a change that shows at once", () => {
  heldClock();
  for (const pacing of ["throttle", "debouncedValue"] as const) {
    const [source, setSource] = createSignal(1);
    const told = mount(() =>
      watch(createPacedValue(() => [source()], pacing, { wait: 100, leading: true }).get),
    );
    setSource(2);
    flush();
    expect(told, pacing).toEqual([[1], [2]]);
  }
});

test("a source that comes back to the value shown after a cancel tells a reader nothing", () => {
  heldClock();
  const [source, setSource] = createSignal("a");
  const { cancel, told } = mount(() => {
    const paced = createPacedValue(source, "debouncedValue", { wait: 100, leading: true });
    return { cancel: paced.cancel, told: watch(paced.get) };
  });

  for (const next of ["b", "c"]) {
    setSource(next);
    flush();
  }
  cancel();
  setSource("b");
  flush();
  expect(told).toEqual(["a", "b"]);
});

test("a child that goes away flushes the change that waits", () => {
  heldClock();
  const [source, setSource] = createSignal("a");
  const { get, disposeChild } = mount(() => {
    const paced = createPacedValue(source, "debouncedValue", { wait: 100 });
    const disposeChild = createRoot((dispose) => {
      onCleanup(paced.flush);
      return dispose;
    });
    return { get: paced.get, disposeChild };
  });

  setSource("b");
  flush();
  disposeChild();
  flush();
  expect(get()).toBe("b");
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

test("a request made in an effect may read a signal when it takes effect at once", () => {
  heldClock();
  const [by] = createSignal(2);
  const value = mount(() => {
    const [value, setValue] = createPacedState(1, "throttle", { wait: 100 });
    createEffect(
      () => undefined,
      () => setValue((current) => current + by()),
    );
    return value;
  });

  flush();
  expect(value()).toBe(3);
});
