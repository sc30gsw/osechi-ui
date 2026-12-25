import { NotReadyError } from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { loadingOption, onAClock } from "#/spec/paced.ts";
import { readOnTheServer } from "#/spec/server.ts";

function throttledIn({ library, mount }: PrimitiveBrowserEnv) {
  const ran: unknown[] = [];
  const failing = { next: false };
  const failure = new Error("the callback failed");
  const call = mount(() =>
    library.createThrottledCallback((value?: unknown) => {
      ran.push(value);
      if (failing.next) {
        failing.next = false;
        throw failure;
      }
    }, 100),
  );
  return { call, ran: () => ran.splice(0), failing, failure };
}

export const createThrottledCallbackSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createThrottledCallback.call.first-at-once-last-at-the-end",
      says: "runs the first call at once and the last of those that follow when the wait ends, which starts another wait",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { call, ran } = throttledIn(env);
          call(1);
          expect(ran()).toEqual([1]);
          call(2);
          pass(50);
          call(3);
          pass(49);
          expect(ran()).toEqual([]);
          pass(1);
          expect(ran()).toEqual([3]);
          call(4);
          expect(ran()).toEqual([]);
          pass(100);
          expect(ran()).toEqual([4]);
        }),
    },
    {
      id: "createThrottledCallback.call.at-once-after-a-quiet-wait",
      says: "a call that comes once a wait has passed with none runs at once",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass, running }) => {
          const { call, ran } = throttledIn(env);
          call(1);
          pass(100);
          expect([ran(), running()]).toEqual([[1], 0]);
          call(2);
          expect(ran()).toEqual([2]);
        }),
    },
    {
      id: "createThrottledCallback.call.from-the-callback",
      says: "a call that the callback makes waits its turn",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const ran: number[] = [];
          const again: { call: (value: number) => void } = { call: () => undefined };
          again.call = env.mount(() =>
            env.library.createThrottledCallback((value: number) => {
              ran.push(value);
              if (value < 3) again.call(value + 1);
            }, 100),
          );
          again.call(1);
          expect(ran).toEqual([1]);
          pass(100);
          expect(ran).toEqual([1, 2]);
          pass(100);
          expect(ran).toEqual([1, 2, 3]);
        }),
    },
    {
      id: "createThrottledCallback.throw.first-call",
      says: "an error of the callback reaches the caller, and the next call runs at once",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ running }) => {
          const { call, ran, failing, failure } = throttledIn(env);
          failing.next = true;
          expect(() => call(1)).toThrow(failure);
          expect(running()).toBe(0);
          call(2);
          expect(ran()).toEqual([1, 2]);
        }),
    },
    {
      id: "createThrottledCallback.throw.last-call",
      says: "after a call that throws when the wait ends, the next call runs at once",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass, running }) => {
          const { call, ran, failing, failure } = throttledIn(env);
          call(1);
          call(2);
          failing.next = true;
          expect(() => pass(100)).toThrow(failure);
          expect(running()).toBe(0);
          call(3);
          expect(ran()).toEqual([1, 2, 3]);
        }),
    },
    {
      id: "createThrottledCallback.options.wait-read-when-it-starts",
      says: "reads the wait each time one starts",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const ran: number[] = [];
          const [wait, setWait] = env.createSignal(100);
          const call = env.mount(() =>
            env.library.createThrottledCallback((value: number) => ran.push(value), wait),
          );
          call(1);
          setWait(300);
          call(2);
          pass(100);
          expect(ran).toEqual([1, 2]);
          call(3);
          pass(299);
          expect(ran).toEqual([1, 2]);
          pass(1);
          expect(ran).toEqual([1, 2, 3]);
        }),
    },
    {
      id: "createThrottledCallback.options.loading",
      says: "a call made while the wait is still loading throws Solid's NotReadyError and does not run, and calls work once it has loaded",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { option, loads } = loadingOption<number>();
        const ran: number[] = [];
        const call = env.mount(() =>
          env.library.createThrottledCallback((value: number) => void ran.push(value), option()),
        );
        expect(() => call(1)).toThrow(NotReadyError);
        expect(ran).toEqual([]);
        await loads(100);
        env.flush();
        onAClock(env, ({ pass }) => {
          call(2);
          call(3);
          expect(ran).toEqual([2]);
          pass(100);
          expect(ran).toEqual([2, 3]);
        });
      },
    },
    {
      id: "createThrottledCallback.unmount.drops-the-waiting-call",
      says: "drops the call that waits when its owner is disposed, and runs none after",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass, running }) => {
          const { call, ran } = throttledIn(env);
          call(1);
          call(2);
          env.unmount();
          expect(running()).toBe(0);
          call(3);
          pass(500);
          expect(ran()).toEqual([1]);
        }),
    },
    {
      id: "createThrottledCallback.server.does-nothing",
      says: "on the server a call does nothing and no browser global is read",
      status: "holds",
      env: "server",
      check: (env) => {
        const ran: string[] = [];
        const { touched } = readOnTheServer(env, () => {
          env.library.createThrottledCallback(() => ran.push("ran"), 100)();
        });
        expect([touched, ran]).toEqual([[], []]);
      },
    },
  ],
};
