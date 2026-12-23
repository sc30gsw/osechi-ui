import { createEffect } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { createStorage, readStorage } from "#/src/internal-storage.ts";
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
