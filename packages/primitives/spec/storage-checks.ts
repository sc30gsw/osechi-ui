import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveEntry } from "#/spec/format.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { StorageOptions, StorageReadOptions, StorageReturn } from "#/src/types.ts";

type Library = PrimitiveBrowserEnv["library"];

type Kind = {
  readonly unit: string;
  readonly area: "localStorage" | "sessionStorage";
  readonly create: <T = string>(
    library: Library,
    options: StorageOptions<T>,
  ) => StorageReturn<T | undefined>;
  readonly read: <T = string>(library: Library, options: StorageReadOptions<T>) => T | undefined;
};

type Subject = {
  readonly env: PrimitiveBrowserEnv;
  readonly storage: Storage;
  readonly key: string;
  readonly hook: <T = string>(options?: Partial<StorageOptions<T>>) => StorageReturn<T | undefined>;
  readonly elsewhere: (write: (storage: Storage) => void) => Promise<void>;
};

const key = "kept";

const upperCased = {
  serialize: (value: string) => value.toUpperCase(),
  deserialize: (text: string) => text.toLowerCase(),
};

function anotherPage(area: Kind["area"]): { storage: Storage; close: () => void } {
  const frame = document.createElement("iframe");
  document.body.append(frame);
  const page = frame.contentWindow;
  if (!page) throw new Error("the frame has no window");
  return { storage: page[area], close: () => frame.remove() };
}

function silenced({ replaced }: PrimitiveBrowserEnv, run: (warnings: unknown[]) => void): void {
  const warnings: unknown[] = [];
  const restore = replaced(console, "warn", (...said: unknown[]) => {
    warnings.push(said[0]);
  });
  try {
    run(warnings);
  } finally {
    restore();
  }
}

export function storageEntries(kind: Kind): readonly PrimitiveEntry[] {
  const { unit, area } = kind;
  const inTheBrowser = (
    id: string,
    says: string,
    check: (subject: Subject) => void | Promise<void>,
  ): PrimitiveEntry => ({
    id: `${unit}.${id}`,
    says,
    status: "holds",
    env: "browser",
    check: async (env) => {
      const storage = window[area];
      storage.clear();
      const frames: (() => void)[] = [];
      try {
        await check({
          env,
          storage,
          key,
          hook: (options) => env.mount(() => kind.create(env.library, { key, ...options })),
          elsewhere: async (write) => {
            const page = anotherPage(area);
            frames.push(page.close);
            const heard = env.record(window, "storage");
            write(page.storage);
            await env.witnessed(heard, (seen) => seen.length > 0, "a storage event");
            env.flush();
          },
        });
      } finally {
        env.unmount();
        for (const close of frames) close();
        storage.clear();
      }
    },
  });
  const refusing = (
    id: string,
    says: string,
    refuse: (env: PrimitiveBrowserEnv) => () => void,
  ): PrimitiveEntry =>
    inTheBrowser(
      `refused.${id}`,
      `${says}, gives the default, keeps what is set or removed for every hook of the page, throws nothing and warns in development`,
      ({ env, storage, hook }) => {
        storage.setItem(key, JSON.stringify("old"));
        silenced(env, (warnings) => {
          const restore = refuse(env);
          try {
            const [value, setValue, removeValue] = hook({ defaultValue: "default" });
            const [other] = hook({ defaultValue: "default" });
            setValue("set");
            env.flush();
            expect([value(), other()]).toEqual(["set", "set"]);
            removeValue();
            env.flush();
            expect([value(), other()]).toEqual(["default", "default"]);
          } finally {
            restore();
          }
          expect(warnings.length).not.toBe(0);
        });
        expect(storage.getItem(key)).toBe(JSON.stringify("old"));
      },
    );

  return [
    inTheBrowser(
      "start.default-when-empty",
      "gives defaultValue where the storage holds nothing under the key, and stores it",
      ({ storage, hook }) => {
        const [value] = hook({ defaultValue: "default" });
        expect(value()).toBe("default");
        expect(storage.getItem(key)).toBe('"default"');
      },
    ),
    inTheBrowser(
      "start.nothing-without-a-default",
      "gives undefined and stores nothing where the storage is empty and there is no defaultValue",
      ({ storage, hook }) => {
        const [value] = hook();
        expect([value(), storage.length]).toEqual([undefined, 0]);
      },
    ),
    inTheBrowser(
      "start.stored-value",
      "gives the stored value at its first read in a client-rendered page, a stored null, false or 0 among them",
      ({ env, storage, hook }) => {
        for (const stored of ["stored", null, false, 0, { name: "Ada" }, [1]]) {
          storage.setItem(key, JSON.stringify(stored));
          const [value] = hook<unknown>({ defaultValue: "default" });
          expect(value()).toEqual(stored);
          env.unmount();
        }
      },
    ),
    inTheBrowser(
      "start.text-as-written",
      "gives a stored text that is not JSON as it is, and stores it again as JSON",
      ({ storage, hook }) => {
        storage.setItem(key, "plain text");
        const [value] = hook({ defaultValue: "default" });
        expect([value(), storage.getItem(key)]).toEqual(["plain text", '"plain text"']);
      },
    ),
    inTheBrowser(
      "set.stores-and-shows",
      "stores the value it is given as JSON and shows it, an object among them",
      ({ env, storage, hook }) => {
        const [value, setValue] = hook<unknown>({ defaultValue: "" });
        for (const next of ["hello", { name: "updated" }, [1, 2], null, false]) {
          setValue(next);
          env.flush();
          expect(value()).toEqual(next);
          expect(storage.getItem(key)).toBe(JSON.stringify(next));
        }
      },
    ),
    inTheBrowser(
      "set.updater",
      "calls a function with the value as of the requests before it in the same tick, and stores its result",
      ({ env, storage, hook }) => {
        const [count, setCount] = hook<number>({ defaultValue: 1 });
        setCount((previous) => (previous ?? 0) + 1);
        setCount((previous) => (previous ?? 0) + 1);
        env.flush();
        expect([count(), storage.getItem(key)]).toEqual([3, "3"]);
      },
    ),
    inTheBrowser(
      "set.undefined",
      "stores defaultValue when undefined is set, and removes the entry where there is no defaultValue",
      ({ env, storage, hook }) => {
        const [value, setValue] = hook({ defaultValue: "default" });
        setValue("set");
        setValue(undefined);
        env.flush();
        expect([value(), storage.getItem(key)]).toEqual(["default", '"default"']);
        env.unmount();
        const [bare, setBare] = hook();
        setBare(undefined);
        env.flush();
        expect([bare(), storage.getItem(key)]).toEqual([undefined, null]);
      },
    ),
    inTheBrowser(
      "set.not-serializable",
      "throws what serialize throws, and changes neither the value nor the storage",
      ({ env, storage, hook }) => {
        const [value, setValue] = hook<unknown>({ defaultValue: "default" });
        const circular: { self?: unknown } = {};
        circular.self = circular;
        expect(() => setValue(circular)).toThrow(TypeError);
        env.flush();
        expect([value(), storage.getItem(key)]).toEqual(["default", '"default"']);
      },
    ),
    inTheBrowser(
      "remove.default",
      "removes the entry and shows defaultValue, which it does not store again",
      ({ env, storage, hook }) => {
        const [value, setValue, removeValue] = hook({ defaultValue: "default" });
        setValue("set");
        env.flush();
        removeValue();
        env.flush();
        expect([value(), storage.getItem(key)]).toEqual(["default", null]);
      },
    ),
    inTheBrowser(
      "remove.latest-default",
      "shows defaultValue as it is when the value is removed",
      ({ env, hook }) => {
        const [fallback, setFallback] = env.createSignal("first");
        const [value, , removeValue] = hook({ defaultValue: fallback });
        setFallback("second");
        env.flush();
        expect(value()).toBe("first");
        removeValue();
        env.flush();
        expect(value()).toBe("second");
      },
    ),
    inTheBrowser(
      "codec.custom",
      "stores through serialize and reads through deserialize, each as it is when it is called",
      ({ env, storage, hook }) => {
        storage.setItem(key, "STORED");
        const options = { ...upperCased };
        const [value, setValue] = hook(options);
        expect(value()).toBe("stored");
        setValue("next");
        env.flush();
        expect([value(), storage.getItem(key)]).toEqual(["next", "NEXT"]);
      },
    ),
    inTheBrowser(
      "codec.latest",
      "a codec that reads a signal is read when a value is set, for a value and for a function",
      ({ env, storage, hook }) => {
        const [prefix, setPrefix] = env.createSignal("v1");
        const [value, setValue] = hook({
          defaultValue: "initial",
          serialize: (text) => `${prefix()}:${text}`,
          deserialize: (text) => text.slice(3),
        });
        setPrefix("v2");
        env.flush();
        setValue("next");
        env.flush();
        expect([value(), storage.getItem(key)]).toEqual(["next", "v2:next"]);
        setValue((previous) => `${previous ?? ""}!`);
        env.flush();
        expect([value(), storage.getItem(key)]).toEqual(["next!", "v2:next!"]);
      },
    ),
    inTheBrowser(
      "codec.undefined",
      "takes an undefined from deserialize for no stored value",
      ({ storage, hook }) => {
        storage.setItem(key, "unreadable");
        const [value] = hook({ defaultValue: "default", deserialize: () => undefined as never });
        expect([value(), storage.getItem(key)]).toEqual(["default", '"default"']);
      },
    ),
    inTheBrowser(
      "key.moves",
      "a change of key shows the value of the new key, and leaves the entry of the old one",
      ({ env, storage, hook }) => {
        storage.setItem("other", '"stored"');
        const [name, setName] = env.createSignal(key);
        const [value, setValue] = hook({ key: name, defaultValue: "default" });
        setValue("first");
        setName("other");
        env.flush();
        expect(value()).toBe("stored");
        setValue("second");
        env.flush();
        expect([value(), storage.getItem(key), storage.getItem("other")]).toEqual([
          "second",
          '"first"',
          '"second"',
        ]);
        setName(key);
        env.flush();
        expect(value()).toBe("first");
      },
    ),
    inTheBrowser(
      "key.missing",
      "a change to a key with no entry shows defaultValue and stores it, or shows undefined and stores nothing where there is none",
      ({ env, storage, hook }) => {
        storage.setItem(key, '"stored"');
        const [name, setName] = env.createSignal(key);
        const [bare] = hook({ key: name });
        const [value] = hook({ key: () => `${name()}-too`, defaultValue: "default" });
        setName("missing");
        env.flush();
        expect([bare(), value()]).toEqual([undefined, "default"]);
        expect([storage.getItem("missing"), storage.getItem("missing-too")]).toEqual([
          null,
          '"default"',
        ]);
      },
    ),
    inTheBrowser(
      "peers.follow",
      "two hooks on one key show the same value after each set and each remove, and one on another key keeps its own",
      ({ env, hook }) => {
        const [first, setFirst, removeFirst] = hook({ defaultValue: "default" });
        const [second, setSecond] = hook({ defaultValue: "default" });
        const [stranger] = hook({ key: "other", defaultValue: "alone" });
        setFirst("one");
        env.flush();
        expect([first(), second()]).toEqual(["one", "one"]);
        setSecond((previous) => `${previous ?? ""} two`);
        env.flush();
        expect([first(), second()]).toEqual(["one two", "one two"]);
        removeFirst();
        env.flush();
        expect([first(), second(), stranger()]).toEqual(["default", "default", "alone"]);
      },
    ),
    inTheBrowser(
      "peers.first-default-wins",
      "two hooks on one empty key with different defaults both show the default of the first",
      ({ storage, hook, env }) => {
        const [first] = hook({ defaultValue: "first" });
        const [second] = hook({ defaultValue: "second" });
        env.flush();
        expect([first(), second(), storage.getItem(key)]).toEqual(["first", "first", '"first"']);
      },
    ),
    inTheBrowser(
      "peers.no-sync",
      "a hook with sync off keeps its value while another changes the key, and still shows what it sets itself",
      ({ env, hook }) => {
        const [follows, setFollows] = env.createSignal(false);
        const [alone, setAlone] = hook({ defaultValue: "default", sync: follows });
        const [, setOther] = hook({ defaultValue: "default" });
        setOther("other");
        env.flush();
        expect(alone()).toBe("default");
        setAlone("own");
        env.flush();
        expect(alone()).toBe("own");
        setFollows(true);
        env.flush();
        setOther("followed");
        env.flush();
        expect(alone()).toBe("followed");
      },
    ),
    inTheBrowser(
      "tabs.follow",
      "follows a value another page of the site stores, and shows defaultValue once that page removes it",
      async ({ storage, hook, elsewhere }) => {
        const [value] = hook({ defaultValue: "default" });
        await elsewhere((theirs) => theirs.setItem(key, '"theirs"'));
        expect(value()).toBe("theirs");
        await elsewhere((theirs) => theirs.removeItem(key));
        expect([value(), storage.getItem(key)]).toEqual(["default", null]);
      },
    ),
    inTheBrowser(
      "tabs.clear",
      "shows defaultValue once another page clears the whole storage",
      async ({ env, storage, hook, elsewhere }) => {
        const [value, setValue] = hook({ defaultValue: "default" });
        setValue("set");
        env.flush();
        await elsewhere((theirs) => theirs.clear());
        expect([value(), storage.getItem(key)]).toEqual(["default", null]);
      },
    ),
    inTheBrowser(
      "tabs.other-key",
      "ignores what another page stores under another key",
      async ({ hook, elsewhere }) => {
        const [value] = hook({ defaultValue: "original" });
        await elsewhere((theirs) => theirs.setItem("other", '"intruder"'));
        expect(value()).toBe("original");
      },
    ),
    inTheBrowser(
      "tabs.other-storage",
      "does not read its value again when another page stores one under the same key of the other storage",
      async ({ env, hook }) => {
        const [value] = hook({
          defaultValue: "original",
          serialize: (text) => JSON.stringify(text.toUpperCase()),
        });
        const other = area === "localStorage" ? "sessionStorage" : "localStorage";
        const page = anotherPage(other);
        const heard = env.record(window, "storage");
        try {
          page.storage.setItem(key, '"intruder"');
          await env.witnessed(heard, (seen) => seen.length > 0, "a storage event");
          env.flush();
          expect(value()).toBe("original");
        } finally {
          page.storage.removeItem(key);
          page.close();
        }
      },
    ),
    inTheBrowser(
      "tabs.last-write",
      "when this page stores a value before it hears of an older one of another page, it keeps its own, which is what the storage holds",
      async ({ storage, hook, elsewhere }) => {
        const [value, setValue] = hook({ defaultValue: "default" });
        await elsewhere((theirs) => {
          theirs.setItem(key, '"theirs"');
          setValue("ours");
        });
        expect([value(), storage.getItem(key)]).toEqual(["ours", '"ours"']);
      },
    ),
    inTheBrowser(
      "tabs.no-sync",
      "a hook with sync off keeps its value when another page changes the key",
      async ({ hook, elsewhere }) => {
        const [value] = hook({ defaultValue: "default", sync: false });
        await elsewhere((theirs) => theirs.setItem(key, '"theirs"'));
        expect(value()).toBe("default");
      },
    ),
    refusing(
      "access",
      "where reading the storage throws, as with cookies blocked",
      ({ replaced }) =>
        replaced(
          window,
          area,
          new Proxy({} as Storage, {
            get: () => {
              throw new DOMException("blocked", "SecurityError");
            },
          }),
        ),
    ),
    refusing("no-storage", "where the browser has no storage", ({ replaced }) =>
      replaced(window, area, undefined),
    ),
    inTheBrowser(
      "refused.quota",
      "shows a value the storage has no room for in every hook of the page, and leaves the stored one",
      ({ env, storage, hook }) => {
        const [value, setValue] = hook({ defaultValue: "default" });
        const [other] = hook({ defaultValue: "default" });
        silenced(env, (warnings) => {
          const large = "x".repeat(6_000_000);
          setValue(large);
          env.flush();
          expect([value() === large, other() === large]).toEqual([true, true]);
          expect(warnings).toEqual([
            `[osechi] ${area} is refused, so the value lives only on this page.`,
          ]);
        });
        expect(storage.getItem(key)).toBe('"default"');
      },
    ),
    inTheBrowser(
      "lifecycle.dispose",
      "stops following and stores nothing once its owner is disposed",
      async ({ env, storage, hook, elsewhere }) => {
        const [value, setValue, removeValue] = hook({ defaultValue: "default" });
        env.unmount();
        setValue("late");
        removeValue();
        expect(storage.getItem(key)).toBe('"default"');
        await elsewhere((theirs) => theirs.setItem(key, '"theirs"'));
        expect(value()).toBe("default");
      },
    ),
    inTheBrowser(
      "read-value.stored-or-default",
      "the plain function gives the stored value, or defaultValue where there is none, through deserialize when it is given, and stores nothing",
      ({ env, storage }) => {
        const read = <T = string>(options?: Partial<StorageReadOptions<T>>) =>
          kind.read(env.library, { key, ...options });
        expect([read(), read({ defaultValue: "default" }), storage.length]).toEqual([
          undefined,
          "default",
          0,
        ]);
        storage.setItem(key, '{"name":"Ada"}');
        expect(read<unknown>({ defaultValue: "default" })).toEqual({ name: "Ada" });
        expect(read({ deserialize: (text) => text.slice(2, 6) })).toBe("name");
        storage.setItem(key, "plain text");
        expect(read()).toBe("plain text");
      },
    ),
    inTheBrowser(
      "read-value.refused",
      "the plain function gives defaultValue where the storage is refused",
      ({ env }) => {
        silenced(env, () => {
          const restore = env.replaced(window, area, undefined);
          try {
            expect(kind.read(env.library, { key, defaultValue: "default" })).toBe("default");
          } finally {
            restore();
          }
        });
      },
    ),
    {
      id: `${unit}.server.loading-value`,
      says: "is defaultValue on the server, where the plain function gives it too, setValue and removeValue do nothing and no browser resource is read",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          const [value, setValue, removeValue] = kind.create(env.library, {
            key,
            defaultValue: "default",
          });
          setValue("set");
          removeValue();
          see(value(), kind.create(env.library, { key })[0]());
          see(kind.read(env.library, { key, defaultValue: "default" }));
        });
        expect(read).toEqual({ touched: [], seen: ["default", undefined, "default"] });
      },
    },
  ];
}
