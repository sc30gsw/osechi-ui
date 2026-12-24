import { createMemo, createStore, Loading } from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { loggedDuring } from "#/spec/logged.ts";

export const createLoggerSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createLogger.log.mount-update-unmount",
      says: "logs mounted and updated with the values, and unmounted without them",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { library, mount, unmount, flush, createSignal } = env;
        const [count, setCount] = createSignal(1);
        const user = { name: "Ann" };
        const lines = loggedDuring(env, () => {
          mount(() => library.createLogger("Cart", () => [user, count()]));
          setCount(2);
          flush();
          unmount();
        });
        expect(lines).toEqual([
          ["Cart mounted", user, 1],
          ["Cart updated", user, 2],
          ["Cart unmounted"],
        ]);
        expect(lines[0]?.[1]).toBe(user);
      },
    },
    {
      id: "createLogger.log.same-values",
      says: "logs nothing when the values are read again and each is the same, or for values that cannot change",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { library, mount, unmount, flush, createSignal } = env;
        const [tick, setTick] = createSignal(0);
        const user = { name: "Ann" };
        const lines = loggedDuring(env, () => {
          mount(() =>
            library.createLogger("Live", () => {
              tick();
              return [user, Number.NaN];
            }),
          );
          mount(() => library.createLogger("Fixed", [user]));
          setTick(1);
          flush();
          unmount();
        });
        expect(lines).toEqual([
          ["Live mounted", user, Number.NaN],
          ["Fixed mounted", user],
          ["Fixed unmounted"],
          ["Live unmounted"],
        ]);
      },
    },
    {
      id: "createLogger.log.equal-object",
      says: "logs updated for a new object, even one equal to the last",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { library, mount, flush, createSignal } = env;
        const [user, setUser] = createSignal({ name: "Ann" });
        const lines = loggedDuring(env, () => {
          mount(() => library.createLogger("Card", () => [user()]));
          setUser({ name: "Ann" });
          flush();
        });
        expect(lines).toEqual([
          ["Card mounted", { name: "Ann" }],
          ["Card updated", { name: "Ann" }],
        ]);
      },
    },
    {
      id: "createLogger.log.other-length",
      says: "logs updated for a list that is longer or shorter than the last and otherwise the same",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { library, mount, flush, createSignal } = env;
        const [tags, setTags] = createSignal(["a"]);
        const lines = loggedDuring(env, () => {
          mount(() => library.createLogger("Tags", tags));
          setTags(["a", "b"]);
          flush();
          setTags(["a"]);
          flush();
        });
        expect(lines).toEqual([
          ["Tags mounted", "a"],
          ["Tags updated", "a", "b"],
          ["Tags updated", "a"],
        ]);
      },
    },
    {
      id: "createLogger.log.current-name",
      says: "uses the component's name as it is when it logs, and logs nothing for a change of it alone",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { library, mount, unmount, flush, createSignal } = env;
        const [name, setName] = createSignal("Draft");
        const lines = loggedDuring(env, () => {
          mount(() => library.createLogger(name, []));
          setName("Post");
          flush();
          unmount();
        });
        expect(lines).toEqual([["Draft mounted"], ["Post unmounted"]]);
      },
    },
    {
      id: "createLogger.log.name-gone",
      says: "logs unmounted under the last name when the state that gave it is gone at the unmount",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { library, mount, flush, createSignal } = env;
        const [user, setUser] = createSignal<{ name: string } | undefined>({ name: "Ann" });
        const name = () => {
          const current = user();
          if (!current) throw new Error("The user is gone.");
          return current.name;
        };
        const lines = loggedDuring(env, () => {
          mount(() =>
            createMemo(() => {
              if (user()) library.createLogger(name, [1]);
            }),
          );
          setUser(undefined);
          flush();
        });
        expect(lines).toEqual([["Ann mounted", 1], ["Ann unmounted"]]);
      },
    },
    {
      id: "createLogger.log.name-loading",
      says: "waits for a name that is still loading, and logs nothing when the owner is disposed first",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { library, mount, unmount, flush } = env;
        const { promise, resolve } = Promise.withResolvers<string>();
        const lines: unknown[][] = [];
        const under = (name: () => Promise<string>) =>
          mount(() =>
            Loading({
              get children() {
                library.createLogger(createMemo(name), [1]);
                return undefined;
              },
            }),
          );
        const restore = env.replaced(console, "log", (...line: unknown[]) => {
          lines.push(line);
        });
        try {
          under(() => new Promise<string>(() => {}));
          unmount();
          under(() => promise);
          expect(lines).toEqual([]);
          resolve("Cart");
          await promise;
          await new Promise((settled) => setTimeout(settled));
          flush();
          unmount();
        } finally {
          restore();
        }
        expect(lines).toEqual([["Cart mounted", 1], ["Cart unmounted"]]);
      },
    },
    {
      id: "createLogger.log.store-list",
      says: "logs updated when an item of a store's list is added or replaced in place",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { library, mount, flush } = env;
        const [store, setStore] = createStore({ tags: ["a"] });
        const lines = loggedDuring(env, () => {
          mount(() => library.createLogger("Tags", () => store.tags));
          setStore((draft) => {
            draft.tags.push("b");
          });
          flush();
          setStore((draft) => {
            draft.tags[0] = "z";
          });
          flush();
        });
        expect(lines).toEqual([
          ["Tags mounted", "a"],
          ["Tags updated", "a", "b"],
          ["Tags updated", "z", "b"],
        ]);
      },
    },
    {
      id: "createLogger.server.nothing",
      says: "logs nothing on the server",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const touched = browserResourcesReadDuring(() => {
          const lines = loggedDuring({ replaced: replacedOnTheServer }, () => {
            render(() => {
              library.createLogger("Cart", () => [1]);
              return "";
            });
          });
          expect(lines).toEqual([]);
        });
        expect(touched).toEqual([]);
      },
    },
  ],
};

function replacedOnTheServer<T extends object, K extends keyof T>(
  target: T,
  key: K,
  value: T[K] | undefined,
): () => void {
  const original = target[key];
  Reflect.set(target, key, value);
  return () => {
    Reflect.set(target, key, original);
  };
}
