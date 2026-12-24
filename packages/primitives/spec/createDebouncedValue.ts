import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { loadingOption, onAClock, onAPage } from "#/spec/paced.ts";
import { readOnTheServer } from "#/spec/server.ts";

type Options = Parameters<PrimitiveBrowserEnv["library"]["createDebouncedValue"]>[2];

function debouncedIn(env: PrimitiveBrowserEnv, options?: Options) {
  const [source, setSource] = env.createSignal("a");
  const [value, cancel, handlers] = env.mount(() =>
    env.library.createDebouncedValue(source, 200, options),
  );
  const change = (next: string) => {
    setSource(next);
    env.flush();
  };
  return { value, cancel, handlers, change };
}

export const createDebouncedValueSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createDebouncedValue.initial.value",
      says: "starts at the value of the source",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, () => {
          const { value } = debouncedIn(env);
          expect(value()).toBe("a");
        }),
    },
    {
      id: "createDebouncedValue.change.once-quiet",
      says: "takes a change once the source has held for the wait",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { value, change } = debouncedIn(env);
          change("b");
          expect(value()).toBe("a");
          pass(199);
          expect(value()).toBe("a");
          pass(1);
          expect(value()).toBe("b");
        }),
    },
    {
      id: "createDebouncedValue.change.last-of-a-burst",
      says: "takes the last of the changes that come within the wait of each other, and shows none between",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { value, change } = debouncedIn(env);
          for (const next of ["b", "c", "d"]) {
            change(next);
            expect(value()).toBe("a");
            pass(100);
            expect(value()).toBe("a");
          }
          pass(100);
          expect(value()).toBe("d");
        }),
    },
    {
      id: "createDebouncedValue.change.equal-value",
      says: "a source that gives the value it held is no change, so the wait goes on",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const [source, setSource] = env.createSignal({ text: "a" });
          const [value] = env.mount(() =>
            env.library.createDebouncedValue(() => source().text, 200),
          );
          setSource({ text: "b" });
          pass(150);
          setSource({ text: "b" });
          pass(50);
          expect(value()).toBe("b");
        }),
    },
    {
      id: "createDebouncedValue.options.read-at-a-change",
      says: "reads wait and leading when the source changes, so a change of them alone does nothing",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass, running }) => {
          const [source, setSource] = env.createSignal("a");
          const [wait, setWait] = env.createSignal(200);
          const [leading, setLeading] = env.createSignal(false);
          const [value] = env.mount(() =>
            env.library.createDebouncedValue(source, wait, { leading }),
          );
          setSource("b");
          env.flush();
          setWait(500);
          setLeading(true);
          pass(200);
          expect([value(), running()]).toEqual(["b", 0]);
          setSource("c");
          env.flush();
          expect(value()).toBe("c");
          setSource("d");
          pass(499);
          expect(value()).toBe("c");
          pass(1);
          expect(value()).toBe("d");
        }),
    },
    {
      id: "createDebouncedValue.options.loading",
      says: "with wait or leading still loading the page shows the first value, a change waits for the option, and the component's body runs once",
      status: "holds",
      env: "browser",
      check: async (env) => {
        for (const name of ["wait", "leading"] as const) {
          const { option, loads } = loadingOption<never>();
          const [source, setSource] = env.createSignal("a");
          const took = { flush: () => undefined as void };
          const page = onAPage(env, () => {
            const loading = option();
            const [value, , { flush }] = env.library.createDebouncedValue(
              source,
              name === "wait" ? loading : 100_000,
              { leading: name === "wait" ? false : loading },
            );
            took.flush = flush;
            return value;
          });
          expect(page.text(), name).toBe("a");
          setSource("b");
          env.flush();
          expect(page.text(), name).toBe("a");
          await loads((name === "wait" ? 100_000 : true) as never);
          env.flush();
          expect(page.text(), name).toBe(name === "wait" ? "a" : "b");
          took.flush();
          env.flush();
          expect([page.text(), page.bodies()], name).toEqual(["b", 1]);
        }
      },
    },
    {
      id: "createDebouncedValue.leading.first-at-once",
      says: "with leading, shows the first change in the flush that made it",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, () => {
          const { value, change } = debouncedIn(env, { leading: true });
          change("b");
          expect(value()).toBe("b");
        }),
    },
    {
      id: "createDebouncedValue.leading.last-once-quiet",
      says: "with leading, shows the last of the changes that follow the first once it is quiet, and none between",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { value, change } = debouncedIn(env, { leading: true });
          change("b");
          pass(100);
          change("c");
          pass(100);
          change("d");
          pass(199);
          expect(value()).toBe("b");
          pass(1);
          expect(value()).toBe("d");
          pass(1_000);
          expect(value()).toBe("d");
        }),
    },
    {
      id: "createDebouncedValue.leading.again-once-quiet",
      says: "with leading, the first change after the wait shows at once again",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { value, change } = debouncedIn(env, { leading: true });
          change("b");
          pass(200);
          expect(value()).toBe("b");
          change("c");
          expect(value()).toBe("c");
        }),
    },
    {
      id: "createDebouncedValue.cancel.keeps-the-value",
      says: "cancel drops the change that waits, from the second item and from the handlers alike",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const from of ["the tuple", "the handlers"]) {
          onAClock(env, ({ pass }) => {
            const { value, cancel, handlers, change } = debouncedIn(env);
            change("b");
            (from === "the tuple" ? cancel : handlers.cancel)();
            pass(500);
            expect(value(), from).toBe("a");
            change("c");
            pass(200);
            expect(value(), from).toBe("c");
          });
        }
      },
    },
    {
      id: "createDebouncedValue.flush.takes-the-waiting-change",
      says: "flush takes the change that waits at once, and ends the wait",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ running }) => {
          const { value, change, handlers } = debouncedIn(env);
          change("b");
          handlers.flush();
          env.flush();
          expect([value(), running()]).toEqual(["b", 0]);
        }),
    },
    {
      id: "createDebouncedValue.flush.nothing-waiting",
      says: "flush with no change waiting changes nothing, after a cancel too",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { value, change, handlers } = debouncedIn(env);
          handlers.flush();
          env.flush();
          expect(value()).toBe("a");
          change("b");
          handlers.cancel();
          handlers.flush();
          pass(500);
          expect(value()).toBe("a");
        }),
    },
    {
      id: "createDebouncedValue.unmount.drops-the-waiting-change",
      says: "drops the change that waits when its owner is disposed, and neither flush nor a change shows one after",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ running }) => {
          const { value, change, cancel, handlers } = debouncedIn(env);
          change("b");
          env.unmount();
          handlers.flush();
          cancel();
          change("c");
          expect([value(), running()]).toEqual(["a", 0]);
        }),
    },
    {
      id: "createDebouncedValue.server.initial-value",
      says: "gives the value of the source on the server without reading a browser global",
      status: "holds",
      env: "server",
      check: (env) => {
        const { touched, seen } = readOnTheServer(env, (read) => {
          const [value] = env.library.createDebouncedValue(() => "a", 200, { leading: true });
          read(value());
        });
        expect([touched, seen]).toEqual([[], ["a"]]);
      },
    },
  ],
};
