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
