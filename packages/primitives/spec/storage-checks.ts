import { insert, render } from "@solidjs/web";
import {
  createComponent,
  createEffect,
  createMemo,
  Loading,
  NotReadyError,
  onCleanup,
} from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveEntry } from "#/spec/format.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type {
  StorageOptions,
  StorageReadOptions,
  StorageRemoveOptions,
  StorageReturn,
  StorageWriteOptions,
} from "#/src/types.ts";

type Library = PrimitiveBrowserEnv["library"];

type Kind = {
  readonly unit: string;
  readonly area: "localStorage" | "sessionStorage";
  readonly create: <T = string>(
    library: Library,
    options: StorageOptions<T>,
  ) => StorageReturn<T | undefined>;
  readonly read: <T = string>(library: Library, options: StorageReadOptions<T>) => T | undefined;
  readonly write: <T>(library: Library, options: StorageWriteOptions<T>) => void;
  readonly remove: (library: Library, options: StorageRemoveOptions) => void;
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

function answered<T>() {
  const { promise, resolve } = Promise.withResolvers<T>();
  return {
    option: () => createMemo(() => promise),
    answer: async (env: PrimitiveBrowserEnv, value: T) => {
      resolve(value);
      await promise;
      env.flush();
    },
  };
}

function pageOf(env: PrimitiveBrowserEnv, body: () => () => unknown) {
  const host = document.createElement("div");
  const page = { text: () => host.textContent, bodies: 0 };
  const Part = () => {
    page.bodies += 1;
    const read = body();
    const text = document.createElement("p");
    insert(text, () => String(read()));
    return text;
  };
  const dispose = render(
    () =>
      createComponent(Loading, {
        fallback: "loading",
        get children() {
          return createComponent(Part, {});
        },
      }),
    host,
  );
  env.mount(() => onCleanup(dispose));
  return page;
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
  const heldPage = (env: PrimitiveBrowserEnv) => {
    const [name, setName] = env.createSignal(key);
    const work = Promise.withResolvers<string>();
    const made: { set?: StorageReturn<string | undefined>[1] } = {};
    const page = pageOf(env, () => {
      const [value, setValue] = kind.create(env.library, { key: name, defaultValue: "none" });
      const loaded = createMemo(() => (name() === key ? "ready" : work.promise));
      made.set = setValue;
      return () => `${value()} ${loaded()}`;
    });
    return {
      page,
      work,
      set: (next: Parameters<StorageReturn<string | undefined>[1]>[0]) => {
        made.set?.(next);
        env.flush();
      },
      moveTo: (next: string) => {
        setName(next);
        env.flush();
      },
    };
  };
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
      "start.newer-value",
      "a hook that starts as another one sets the key keeps the newer value, with sync off too",
      ({ env, storage }) => {
        for (const sync of [false, true]) {
          storage.setItem(key, '"old"');
          const [first, second] = env.mount(() => {
            const [value, setValue] = kind.create(env.library, { key });
            createEffect(
              () => undefined,
              () => setValue("new"),
            );
            const [other] = kind.create(env.library, { key, sync, defaultValue: "default" });
            return [value, other] as const;
          });
          env.flush();
          expect([first(), second(), storage.getItem(key)]).toEqual(["new", "new", '"new"']);
          env.unmount();
        }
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
      "codec.untracked",
      "a signal that deserialize or the updater reads is not followed",
      ({ env, storage, hook }) => {
        storage.setItem(key, "stored");
        const [suffix, setSuffix] = env.createSignal("!");
        const [value, setValue] = hook({
          deserialize: (text) => text + suffix(),
          serialize: (text) => text,
        });
        expect(value()).toBe("stored!");
        setSuffix("?");
        env.flush();
        expect(value()).toBe("stored!");
        setValue((previous) => `${previous}${suffix()}`);
        setSuffix(".");
        env.flush();
        expect(value()).toBe("stored!?");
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
      "key.held",
      "while Solid holds a change of key back for async work, a set stores under the key the page shows and reaches its other hooks at once, and the new key's default is stored once the change shows",
      async ({ env, storage }) => {
        const { page, set, moveTo, work } = heldPage(env);
        const [peer] = env.mount(() => kind.create(env.library, { key, defaultValue: "none" }));
        env.flush();
        moveTo("other");
        set("typed");
        expect([peer(), storage.getItem(key)]).toEqual(["typed", '"typed"']);
        expect(storage.getItem("other")).toBe(null);
        work.resolve("done");
        await work.promise;
        env.flush();
        expect([page.text(), storage.getItem(key), storage.getItem("other")]).toEqual([
          "none done",
          '"typed"',
          '"none"',
        ]);
      },
    ),
    inTheBrowser(
      "key.held-return",
      "a value that another hook sets after a set made in a held change of key shows when the key goes back, during the hold or after it",
      async ({ env, storage }) => {
        for (const ends of [false, true]) {
          storage.clear();
          const { page, set, moveTo, work } = heldPage(env);
          const [, setPeer] = env.mount(() => kind.create<string>(env.library, { key }));
          moveTo("other");
          set("typed");
          if (ends) {
            work.resolve("done");
            await work.promise;
          }
          env.flush();
          setPeer("newer");
          env.flush();
          moveTo(key);
          expect([page.text(), storage.getItem(key)]).toEqual(["newer ready", '"newer"']);
          set((previous) => `${previous}!`);
          expect([page.text(), storage.getItem(key)]).toEqual(["newer! ready", '"newer!"']);
          env.unmount();
        }
      },
    ),
    inTheBrowser(
      "key.held-updater",
      "in a held change of key an updater gets the value as the other hooks last set it, where the storage is refused too",
      ({ env }) => {
        silenced(env, () => {
          for (const refused of [false, true]) {
            const restore = refused ? env.replaced(window, area, undefined) : () => undefined;
            try {
              const { set, moveTo } = heldPage(env);
              const [peer, setPeer] = env.mount(() => kind.create<string>(env.library, { key }));
              set("5");
              moveTo("other");
              set((previous) => `${previous}+1`);
              expect(peer()).toBe("5+1");
              setPeer("10");
              env.flush();
              set((previous) => `${previous}+1`);
              expect(peer()).toBe("10+1");
            } finally {
              env.unmount();
              restore();
            }
          }
        });
      },
    ),
    inTheBrowser(
      "loading.key",
      "with a key that is still loading the page waits, a set and a remove throw Solid's NotReadyError and store nothing, and then it shows the stored value, with the component's body run once",
      async ({ env, storage }) => {
        storage.setItem(key, '"stored"');
        const name = answered<string>();
        const made: { commands?: readonly (() => void)[] } = {};
        const page = pageOf(env, () => {
          const [value, setValue, removeValue] = kind.create(env.library, {
            key: name.option(),
            defaultValue: "default",
          });
          made.commands = [() => setValue("early"), removeValue];
          return value;
        });
        expect(page.text()).toBe("loading");
        for (const command of made.commands ?? []) expect(command).toThrow(NotReadyError);
        expect([storage.length, storage.getItem(key)]).toEqual([1, '"stored"']);
        await name.answer(env, key);
        expect([page.text(), page.bodies]).toEqual(["stored", 1]);
      },
    ),
    inTheBrowser(
      "loading.default",
      "with a defaultValue that is still loading the page waits, then shows and stores it, with the component's body run once, and a stored value shows at once",
      async ({ env, storage }) => {
        const user = answered<string>();
        const page = pageOf(
          env,
          () => kind.create(env.library, { key, defaultValue: user.option() })[0],
        );
        storage.setItem("other", '"stored"');
        const stored = pageOf(
          env,
          () => kind.create(env.library, { key: "other", defaultValue: user.option() })[0],
        );
        expect([page.text(), storage.getItem(key), stored.text()]).toEqual([
          "loading",
          null,
          "stored",
        ]);
        await user.answer(env, "Ada");
        expect([page.text(), storage.getItem(key), page.bodies]).toEqual(["Ada", '"Ada"', 1]);
        expect(stored.text()).toBe("stored");
      },
    ),
    inTheBrowser(
      "loading.default-command",
      "while defaultValue is loading a set stores and shows its value, one that needs the default throws Solid's NotReadyError and changes nothing, and a removal by another hook shows the default once it has loaded",
      async ({ env, storage, hook }) => {
        const load = Promise.withResolvers<string>();
        const [value, setValue, removeValue] = env.mount(() => {
          const user = createMemo(() => load.promise);
          return kind.create(env.library, { key, defaultValue: user });
        });
        const [, , removeOther] = hook();
        setValue("typed");
        env.flush();
        expect([value(), storage.getItem(key)]).toEqual(["typed", '"typed"']);
        for (const command of [() => setValue(undefined), removeValue]) {
          expect(command).toThrow(NotReadyError);
        }
        env.flush();
        expect([value(), storage.getItem(key)]).toEqual(["typed", '"typed"']);
        removeOther();
        env.flush();
        load.resolve("Ada");
        await load.promise;
        env.flush();
        expect([value(), storage.getItem(key)]).toEqual(["Ada", null]);
      },
    ),
    inTheBrowser(
      "loading.sync",
      "a hook whose sync is still loading follows the others, as by default, and stops once it has loaded as false",
      async ({ env, hook }) => {
        const sync = answered<boolean>();
        const [value] = env.mount(() => kind.create(env.library, { key, sync: sync.option() }));
        const [, setOther] = hook();
        setOther("followed");
        env.flush();
        expect(value()).toBe("followed");
        await sync.answer(env, false);
        setOther("alone");
        env.flush();
        expect(value()).toBe("followed");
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
      "follows a value another page of the origin stores, and shows defaultValue once that page removes it",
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
            `[osechi] ${area} refused to be read or written. What a hook sets then lives only on this page.`,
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
    inTheBrowser(
      "write-value.stores-and-tells",
      "the plain function stores a value as JSON, and every hook of the page that follows the key shows it",
      ({ env, storage, hook }) => {
        const [value] = hook<unknown>({ defaultValue: "default" });
        const [alone] = hook<unknown>({ defaultValue: "default", sync: false });
        const [stranger] = hook<unknown>({ key: "other", defaultValue: "other" });
        for (const next of ["written", { name: "Ada" }, null, false]) {
          kind.write(env.library, { key, value: next });
          env.flush();
          expect([value(), alone(), stranger()]).toEqual([next, "default", "other"]);
          expect(storage.getItem(key)).toBe(JSON.stringify(next));
        }
      },
    ),
    inTheBrowser(
      "write-value.serialize",
      "the plain function stores what serialize gives, and what serialize throws reaches the caller and stores nothing",
      ({ env, storage, hook }) => {
        const [value] = hook({ defaultValue: "default" });
        kind.write(env.library, { key, value: "next", ...upperCased });
        env.flush();
        expect([value(), storage.getItem(key)]).toEqual(["next", "NEXT"]);
        const circular: { self?: unknown } = {};
        circular.self = circular;
        expect(() => kind.write(env.library, { key, value: circular })).toThrow(TypeError);
        env.flush();
        expect([value(), storage.getItem(key)]).toEqual(["next", "NEXT"]);
      },
    ),
    inTheBrowser(
      "write-value.undefined",
      "the plain function removes the entry when it is given undefined, and a hook shows defaultValue",
      ({ env, storage, hook }) => {
        const [value] = hook({ defaultValue: "default" });
        kind.write(env.library, { key, value: "written" });
        kind.write(env.library, { key, value: undefined });
        env.flush();
        expect([value(), storage.getItem(key)]).toEqual(["default", null]);
      },
    ),
    inTheBrowser(
      "write-value.refused",
      "where the storage is refused, the plain functions throw nothing and still change what the hooks of the page show",
      ({ env, hook }) => {
        silenced(env, () => {
          const restore = env.replaced(window, area, undefined);
          try {
            const [value] = hook({ defaultValue: "default" });
            kind.write(env.library, { key, value: "written" });
            env.flush();
            expect(value()).toBe("written");
            kind.remove(env.library, { key });
            env.flush();
            expect(value()).toBe("default");
          } finally {
            restore();
          }
        });
      },
    ),
    inTheBrowser(
      "remove-value.removes-and-tells",
      "the plain function removes the entry of its key alone, and every hook of the page that follows the key shows defaultValue, which is not stored again",
      ({ env, storage, hook }) => {
        storage.setItem("other", '"kept"');
        const [value, setValue] = hook({ defaultValue: "default" });
        const [bare] = hook();
        const [alone, setAlone] = hook({ defaultValue: "default", sync: false });
        setValue("set");
        setAlone("own");
        env.flush();
        kind.remove(env.library, { key });
        env.flush();
        expect([value(), bare(), alone()]).toEqual(["default", undefined, "own"]);
        expect([storage.getItem(key), storage.getItem("other")]).toEqual([null, '"kept"']);
      },
    ),
    {
      id: `${unit}.server.plain-functions`,
      says: "on the server the plain functions that write and remove do nothing and read no browser resource",
      status: "holds",
      env: "server",
      check: (env) => {
        const { touched } = readOnTheServer(env, () => {
          kind.write(env.library, { key, value: "written" });
          kind.remove(env.library, { key });
        });
        expect(touched).toEqual([]);
      },
    },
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
