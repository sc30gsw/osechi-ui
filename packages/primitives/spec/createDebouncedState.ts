import { NotReadyError } from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { loadingOption, onAClock } from "#/spec/paced.ts";
import { readOnTheServer } from "#/spec/server.ts";

export const createDebouncedStateSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createDebouncedState.initial.value",
      says: "starts at the default value",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, () => {
          const [value] = env.mount(() => env.library.createDebouncedState("a", 100));
          expect(value()).toBe("a");
        }),
    },
    {
      id: "createDebouncedState.set.once-quiet",
      says: "takes the last request once no call has come for the wait",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const [value, setValue] = env.mount(() => env.library.createDebouncedState("a", 100));
          setValue("b");
          pass(60);
          setValue("c");
          pass(99);
          expect(value()).toBe("a");
          pass(1);
          expect(value()).toBe("c");
        }),
    },
    {
      id: "createDebouncedState.set.function-of-the-current-value",
      says: "a request that is a function gets the value as it is when the request takes effect",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const [value, setValue] = env.mount(() => env.library.createDebouncedState("a", 100));
          setValue("b");
          setValue((current) => `${current}1`);
          pass(100);
          expect(value()).toBe("a1");
        }),
    },
    {
      id: "createDebouncedState.leading.first-at-once-last-once-quiet",
      says: "with leading, takes the first request at once and the last of those that follow once it is quiet",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const [value, setValue] = env.mount(() =>
            env.library.createDebouncedState("a", 100, { leading: true }),
          );
          setValue("b");
          env.flush();
          expect(value()).toBe("b");
          setValue("c");
          setValue("d");
          pass(99);
          expect(value()).toBe("b");
          pass(1);
          expect(value()).toBe("d");
        }),
    },
    {
      id: "createDebouncedState.leading.again-once-quiet",
      says: "with leading, a wait with no other request changes nothing, and the next request takes effect at once again",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const [value, setValue] = env.mount(() =>
            env.library.createDebouncedState("a", 100, { leading: true }),
          );
          setValue((current) => `${current}0`);
          pass(100);
          expect(value()).toBe("a0");
          setValue("c");
          env.flush();
          expect(value()).toBe("c");
        }),
    },
    {
      id: "createDebouncedState.options.read-at-a-call",
      says: "reads wait and leading when the setter is called",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const [wait, setWait] = env.createSignal(100);
          const [leading, setLeading] = env.createSignal(false);
          const [value, setValue] = env.mount(() =>
            env.library.createDebouncedState("a", wait, { leading }),
          );
          setValue("b");
          setWait(300);
          setLeading(true);
          pass(100);
          expect(value()).toBe("b");
          setValue("c");
          env.flush();
          expect(value()).toBe("c");
          setValue("d");
          pass(299);
          expect(value()).toBe("c");
          pass(1);
          expect(value()).toBe("d");
        }),
    },
    {
      id: "createDebouncedState.options.loading",
      says: "a request made while wait or leading is still loading throws Solid's NotReadyError and changes nothing, and requests work once it has loaded",
      status: "holds",
      env: "browser",
      check: async (env) => {
        for (const name of ["wait", "leading"] as const) {
          const { option, loads } = loadingOption<never>();
          const [value, setValue] = env.mount(() => {
            const loading = option();
            return env.library.createDebouncedState("a", name === "wait" ? loading : 100, {
              leading: name === "wait" ? false : loading,
            });
          });
          expect(() => setValue("b"), name).toThrow(NotReadyError);
          env.flush();
          expect(value(), name).toBe("a");
          await loads((name === "wait" ? 100 : false) as never);
          env.flush();
          onAClock(env, ({ pass }) => {
            setValue("c");
            pass(100);
            expect(value(), name).toBe("c");
          });
        }
      },
    },
    {
      id: "createDebouncedState.unmount.drops-the-waiting-request",
      says: "drops the request that waits when its owner is disposed, and takes none after",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ running }) => {
          const [value, setValue] = env.mount(() => env.library.createDebouncedState("a", 100));
          setValue("b");
          env.unmount();
          setValue("c");
          env.flush();
          expect([value(), running()]).toEqual(["a", 0]);
        }),
    },
    {
      id: "createDebouncedState.server.initial-value",
      says: "gives the default value on the server, where the setter does nothing and no browser global is read",
      status: "holds",
      env: "server",
      check: (env) => {
        const { touched, seen } = readOnTheServer(env, (read) => {
          const [value, setValue] = env.library.createDebouncedState(() => "a", 100);
          setValue("b");
          read(value());
        });
        expect([touched, seen]).toEqual([[], ["a"]]);
      },
    },
  ],
};
