import { NotReadyError } from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { loadingOption, onAClock } from "#/spec/paced.ts";
import { readOnTheServer } from "#/spec/server.ts";

export const createThrottledStateSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createThrottledState.initial.value",
      says: "starts at the default value",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, () => {
          const [value] = env.mount(() => env.library.createThrottledState(0, 100));
          expect(value()).toBe(0);
        }),
    },
    {
      id: "createThrottledState.set.first-at-once-last-at-the-end",
      says: "takes the first request at once and the last of those that follow when the wait ends",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const [value, setValue] = env.mount(() => env.library.createThrottledState(0, 100));
          setValue(1);
          setValue(2);
          setValue(3);
          pass(99);
          expect(value()).toBe(1);
          pass(1);
          expect(value()).toBe(3);
          setValue(4);
          env.flush();
          expect(value()).toBe(3);
          pass(200);
          expect(value()).toBe(4);
          setValue(5);
          env.flush();
          expect(value()).toBe(5);
        }),
    },
    {
      id: "createThrottledState.set.function-of-the-current-value",
      says: "a request that is a function gets the value as it is when the request takes effect",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const [value, setValue] = env.mount(() => env.library.createThrottledState(0, 100));
          setValue((current) => current + 1);
          setValue((current) => current + 10);
          setValue((current) => current + 100);
          pass(100);
          expect(value()).toBe(101);
        }),
    },
    {
      id: "createThrottledState.options.wait-read-when-it-starts",
      says: "reads the wait each time one starts",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const [wait, setWait] = env.createSignal(100);
          const [value, setValue] = env.mount(() => env.library.createThrottledState(0, wait));
          setValue(1);
          setWait(300);
          setValue(2);
          pass(100);
          expect(value()).toBe(2);
          setValue(3);
          pass(299);
          expect(value()).toBe(2);
          pass(1);
          expect(value()).toBe(3);
        }),
    },
    {
      id: "createThrottledState.options.loading",
      says: "a request made while the wait is still loading throws Solid's NotReadyError and changes nothing, and requests work once it has loaded",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { option, loads } = loadingOption<number>();
        const [value, setValue] = env.mount(() => env.library.createThrottledState("a", option()));
        expect(() => setValue("b")).toThrow(NotReadyError);
        env.flush();
        expect(value()).toBe("a");
        await loads(100);
        env.flush();
        onAClock(env, ({ pass }) => {
          setValue("c");
          setValue("d");
          env.flush();
          expect(value()).toBe("c");
          pass(100);
          expect(value()).toBe("d");
        });
      },
    },
    {
      id: "createThrottledState.unmount.drops-the-waiting-request",
      says: "drops the request that waits when its owner is disposed, and takes none after",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ running }) => {
          const [value, setValue] = env.mount(() => env.library.createThrottledState(0, 100));
          setValue(1);
          setValue(2);
          env.flush();
          env.unmount();
          setValue(3);
          env.flush();
          expect([value(), running()]).toEqual([1, 0]);
        }),
    },
    {
      id: "createThrottledState.server.initial-value",
      says: "gives the default value on the server, where the setter does nothing and no browser global is read",
      status: "holds",
      env: "server",
      check: (env) => {
        const { touched, seen } = readOnTheServer(env, (read) => {
          const [value, setValue] = env.library.createThrottledState(() => "a", 100);
          setValue("b");
          read(value());
        });
        expect([touched, seen]).toEqual([[], ["a"]]);
      },
    },
  ],
};
