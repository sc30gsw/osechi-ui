import { insert, render } from "@solidjs/web";
import { createComponent, createEffect, createMemo, createSignal, Loading } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { createStorage, readStorage, writeStorage } from "#/src/internal-storage.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";

const key = "kept";

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

test("what deserialize throws reaches the reader of the value, and a set still replaces the text it refused", () => {
  localStorage.setItem(key, "refused");
  const deserialize = (text: string) => {
    if (text === "refused") throw new Error("no text of mine");
    return text;
  };
  const [value, setValue] = mount(() =>
    createStorage<string>("localStorage", { key, deserialize, serialize: (text) => text }),
  );

  expect(value).toThrow("no text of mine");
  expect(() => readStorage("localStorage", { key, deserialize })).toThrow("no text of mine");
  setValue("replaced");
  flush();
  expect(localStorage.getItem(key)).toBe("replaced");
});

test("a removal by an effect that runs before the hook stored its default keeps the entry out", () => {
  const [value] = mount(() => {
    const made: { remove?: () => void } = {};
    createEffect(
      () => undefined,
      () => made.remove?.(),
    );
    const storage = createStorage("localStorage", { key, defaultValue: "default" });
    made.remove = storage[2];
    return storage;
  });

  expect([value(), localStorage.getItem(key)]).toEqual(["default", null]);
});

test("an effect that sets as the key changes writes the new key, and what it wrote stays", () => {
  localStorage.setItem("second", '"stored"');
  const [value, moveTo] = mount(() => {
    const name = createStorage("sessionStorage", { key: "which", defaultValue: key });
    const storage = createStorage("localStorage", { key: () => name[0]() ?? key });
    createEffect(name[0], (current) => {
      if (current === "second") storage[1]("saved");
    });
    return [storage[0], name[1]] as const;
  });

  try {
    moveTo("second");
    flush();
    flush();
    expect([value(), localStorage.getItem("second")]).toEqual(["saved", '"saved"']);
  } finally {
    sessionStorage.clear();
  }
});

test("a key that moves on while a change of it is held leaves the listeners of two keys at most, and none once the page is gone", () => {
  const listening = new Set<unknown>();
  const added = vi.spyOn(window, "addEventListener");
  const removed = vi.spyOn(window, "removeEventListener");
  const counted = () => {
    for (const [type, listener] of added.mock.calls)
      if (type === "storage") listening.add(listener);
    for (const [, listener] of removed.mock.calls) listening.delete(listener);
    return listening.size;
  };
  const [name, setName] = createSignal(key);
  const never = new Promise<string>(() => undefined);
  const made: { set?: (next: string) => void } = {};
  const root = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () =>
      createComponent(Loading, {
        fallback: "loading",
        get children() {
          const [value, setValue] = createStorage<string>("localStorage", { key: name });
          const loaded = createMemo(() => (name() === key ? "ready" : never));
          made.set = setValue;
          const line = document.createElement("p");
          insert(line, () => `${value()} ${loaded()}`);
          return line;
        },
      }),
    root,
  );
  try {
    flush();
    expect(counted()).toBe(1);
    for (const next of ["second", "third", "fourth", "fifth"]) {
      setName(next);
      flush();
      made.set?.(next);
      flush();
      expect(counted()).toBe(2);
    }
    dispose();
    expect(counted()).toBe(0);
  } finally {
    dispose();
    root.remove();
    added.mockRestore();
    removed.mockRestore();
  }
});

test("a hook that does not follow others reads the storage again as its key comes back", () => {
  const [name, setName] = createSignal(key);
  const [value, setValue] = mount(() =>
    createStorage<string>("localStorage", { key: name, sync: false }),
  );
  setValue("mine");
  setName("second");
  flush();
  localStorage.setItem(key, '"newer"');
  setName(key);
  flush();

  expect(value()).toBe("newer");
});

test("writing undefined removes the entry, whatever serialize would make of it", () => {
  localStorage.setItem(key, "stored");
  writeStorage("localStorage", { key, value: undefined, serialize: String });

  expect(localStorage.getItem(key)).toBeNull();
});

test("a function set before the hook stored its default is given the default", () => {
  const [value] = mount(() => {
    const made: { set?: (next: (previous: number | undefined) => number) => void } = {};
    createEffect(
      () => undefined,
      () => made.set?.((previous) => (previous ?? 100) + 1),
    );
    const storage = createStorage("localStorage", { key, defaultValue: 5 });
    made.set = storage[1];
    return storage;
  });

  expect([value(), localStorage.getItem(key)]).toEqual([6, "6"]);
});
