import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { loadingOption, onAClock, onAPage } from "#/spec/paced.ts";
import { readOnTheServer } from "#/spec/server.ts";

function throttledIn(env: PrimitiveBrowserEnv) {
  const [source, setSource] = env.createSignal("a");
  const value = env.mount(() => env.library.createThrottledValue(source, 1_000));
  const change = (next: string) => {
    setSource(next);
    env.flush();
  };
  return { value, change };
}

export const createThrottledValueSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createThrottledValue.initial.value",
      says: "starts at the value of the source",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, () => {
          const { value } = throttledIn(env);
          expect(value()).toBe("a");
        }),
    },
    {
      id: "createThrottledValue.change.first-at-once-last-at-the-end",
      says: "shows the first change in the flush that made it, and the last of those that follow when the wait ends",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { value, change } = throttledIn(env);
          change("b");
          expect(value()).toBe("b");
          change("c");
          pass(500);
          change("d");
          pass(499);
          expect(value()).toBe("b");
          pass(1);
          expect(value()).toBe("d");
          change("e");
          expect(value()).toBe("d");
          pass(1_000);
          expect(value()).toBe("e");
        }),
    },
    {
      id: "createThrottledValue.change.at-once-after-a-quiet-wait",
      says: "a change that comes once a wait has passed with none shows at once",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { value, change } = throttledIn(env);
          change("b");
          pass(1_000);
          change("c");
          expect(value()).toBe("c");
        }),
    },
    {
      id: "createThrottledValue.change.equal-value",
      says: "a source that gives the value it held is no change, so it starts no wait",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ running }) => {
          const [source, setSource] = env.createSignal({ text: "a" });
          const value = env.mount(() => env.library.createThrottledValue(() => source().text, 100));
          setSource({ text: "a" });
          env.flush();
          expect([value(), running()]).toEqual(["a", 0]);
        }),
    },
    {
      id: "createThrottledValue.options.wait-read-when-it-starts",
      says: "reads the wait each time one starts",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const [source, setSource] = env.createSignal("a");
          const [wait, setWait] = env.createSignal(100);
          const value = env.mount(() => env.library.createThrottledValue(source, wait));
          setSource("b");
          env.flush();
          setWait(300);
          setSource("c");
          pass(100);
          expect(value()).toBe("c");
          setSource("d");
          pass(299);
          expect(value()).toBe("c");
          pass(1);
          expect(value()).toBe("d");
        }),
    },
    {
      id: "createThrottledValue.options.loading",
      says: "with a wait that is still loading the page shows the first value, a change shows once the wait has loaded, and the component's body runs once",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { option, loads } = loadingOption<number>();
        const [source, setSource] = env.createSignal("a");
        const page = onAPage(env, () => env.library.createThrottledValue(source, option()));
        expect(page.text()).toBe("a");
        setSource("b");
        env.flush();
        expect(page.text()).toBe("a");
        await loads(100_000);
        env.flush();
        expect(page.text()).toBe("b");
        setSource("c");
        env.flush();
        expect([page.text(), page.bodies()]).toEqual(["b", 1]);
      },
    },
    {
      id: "createThrottledValue.unmount.drops-the-waiting-change",
      says: "drops the change that waits when its owner is disposed, and shows none after",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ running }) => {
          const { value, change } = throttledIn(env);
          change("b");
          change("c");
          env.unmount();
          change("d");
          expect([value(), running()]).toEqual(["b", 0]);
        }),
    },
    {
      id: "createThrottledValue.server.initial-value",
      says: "gives the value of the source on the server without reading a browser global",
      status: "holds",
      env: "server",
      check: (env) => {
        const { touched, seen } = readOnTheServer(env, (read) => {
          read(env.library.createThrottledValue(() => "a", 100)());
        });
        expect([touched, seen]).toEqual([[], ["a"]]);
      },
    },
  ],
};
