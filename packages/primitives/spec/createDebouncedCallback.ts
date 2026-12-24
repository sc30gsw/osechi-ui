import { NotReadyError, onCleanup } from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { loadingOption, onAClock } from "#/spec/paced.ts";
import { readOnTheServer } from "#/spec/server.ts";

type Library = PrimitiveBrowserEnv["library"];
type Options = Parameters<Library["createDebouncedCallback"]>[1];

function debouncedIn({ library, mount }: PrimitiveBrowserEnv, options: Options) {
  const ran: unknown[][] = [];
  const call = mount(() =>
    library.createDebouncedCallback((...args: unknown[]) => {
      ran.push(args);
    }, options),
  );
  return { call, ran: () => ran.splice(0).map((args) => (args.length === 1 ? args[0] : args)) };
}

export const createDebouncedCallbackSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createDebouncedCallback.call.runs-once-quiet",
      says: "runs once, when no call has come for the delay, and each call starts the delay again",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { call, ran } = debouncedIn(env, 100);
          call(1);
          pass(60);
          call(2);
          pass(99);
          expect(ran()).toEqual([]);
          pass(1);
          expect(ran()).toEqual([2]);
          pass(500);
          expect(ran()).toEqual([]);
        }),
    },
    {
      id: "createDebouncedCallback.call.last-arguments",
      says: "passes every argument of the last call",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { call, ran } = debouncedIn(env, 100);
          call(1);
          call(2, "b");
          pass(100);
          expect(ran()).toEqual([[2, "b"]]);
        }),
    },
    {
      id: "createDebouncedCallback.options.delay-alone-or-in-an-object",
      says: "takes the delay as a number, an accessor, or the delay of an object",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const options of [100, () => 100, { delay: 100 }, { delay: () => 100 }]) {
          onAClock(env, ({ pass }) => {
            const { call, ran } = debouncedIn(env, options);
            call(1);
            pass(99);
            expect(ran()).toEqual([]);
            pass(1);
            expect(ran()).toEqual([1]);
          });
        }
      },
    },
    {
      id: "createDebouncedCallback.options.change-keeps-the-waiting-call",
      says: "a change of the options leaves a waiting call as it is, and the next call follows the new ones",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const [delay, setDelay] = env.createSignal(100);
          const { call, ran } = debouncedIn(env, { delay, flushOnUnmount: true });
          call(1);
          setDelay(200);
          env.flush();
          expect(ran()).toEqual([]);
          pass(100);
          expect(ran()).toEqual([1]);
          call(2);
          pass(199);
          expect(ran()).toEqual([]);
          pass(1);
          expect(ran()).toEqual([2]);
        }),
    },
    {
      id: "createDebouncedCallback.options.loading",
      says: "a call made while the delay is still loading throws Solid's NotReadyError and changes nothing, and calls work once it has loaded",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { option, loads } = loadingOption<number>();
        const { call, ran } = env.mount(() => {
          const ran: number[] = [];
          const save = env.library.createDebouncedCallback(
            (value: number) => void ran.push(value),
            option(),
          );
          return { call: save, ran: () => [...ran] };
        });
        expect(() => call(1)).toThrow(NotReadyError);
        env.flush();
        call.flush();
        expect([ran(), call.isPending()]).toEqual([[], false]);
        await loads(100_000);
        env.flush();
        call(2);
        call.flush();
        expect(ran()).toEqual([2]);
      },
    },
    {
      id: "createDebouncedCallback.options.loading-default",
      says: "leading, maxWait and flushOnUnmount have their defaults while they are still loading, at a call and when the owner is disposed",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const ran: number[] = [];
        const call = env.mount(() =>
          env.library.createDebouncedCallback((value: number) => void ran.push(value), {
            delay: 100_000,
            leading: loadingOption<boolean>().option(),
            maxWait: loadingOption<number>().option(),
            flushOnUnmount: loadingOption<boolean>().option(),
          }),
        );
        call(1);
        expect(ran).toEqual([]);
        call.flush();
        expect(ran).toEqual([1]);
        call(2);
        env.unmount();
        await Promise.resolve();
        expect(ran).toEqual([1]);
      },
    },
    {
      id: "createDebouncedCallback.leading.first-at-once",
      says: "with leading, runs the first call at once and drops those that follow it until it is quiet",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { call, ran } = debouncedIn(env, { delay: 100, leading: true });
          call(1);
          expect(ran()).toEqual([1]);
          call(2);
          call(3);
          pass(500);
          expect(ran()).toEqual([]);
        }),
    },
    {
      id: "createDebouncedCallback.leading.again-once-quiet",
      says: "with leading, the first call after the delay runs at once again",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { call, ran } = debouncedIn(env, { delay: 100, leading: true });
          call(1);
          pass(60);
          call(2);
          pass(99);
          call(3);
          expect(ran()).toEqual([1]);
          pass(100);
          call(4);
          expect(ran()).toEqual([4]);
        }),
    },
    {
      id: "createDebouncedCallback.leading.read-at-the-first-call",
      says: "reads leading at the first call after a quiet time, and keeps it until it is quiet again",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const [leading, setLeading] = env.createSignal(true);
          const { call, ran } = debouncedIn(env, { delay: 100, leading });
          setLeading(false);
          env.flush();
          call(1);
          setLeading(true);
          env.flush();
          call(2);
          expect(ran()).toEqual([]);
          pass(100);
          expect(ran()).toEqual([2]);
          call(3);
          expect(ran()).toEqual([3]);
        }),
    },
    {
      id: "createDebouncedCallback.leading.free-after-a-throw",
      says: "with leading, the call after one that throws runs at once",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass, running }) => {
          const failure = new Error("the callback failed");
          const ran: number[] = [];
          const call = env.mount(() =>
            env.library.createDebouncedCallback(
              (value: number) => {
                ran.push(value);
                if (value === 1) throw failure;
              },
              { delay: 100, leading: true },
            ),
          );
          expect(() => call(1)).toThrow(failure);
          call(2);
          expect(ran).toEqual([1, 2]);
          pass(100);
          expect(running()).toBe(0);
        }),
    },
    {
      id: "createDebouncedCallback.maxWait.runs-while-calls-keep-coming",
      says: "runs the latest call when maxWait ends, though calls keep coming",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { call, ran } = debouncedIn(env, { delay: 100, maxWait: 250 });
          call(1);
          for (const value of [2, 3]) {
            pass(80);
            call(value);
          }
          pass(80);
          expect(ran()).toEqual([]);
          pass(10);
          expect(ran()).toEqual([3]);
          pass(500);
          expect(ran()).toEqual([]);
        }),
    },
    {
      id: "createDebouncedCallback.maxWait.quiet-comes-first",
      says: "a delay that ends before maxWait runs the call once",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { call, ran } = debouncedIn(env, { delay: 100, maxWait: 500 });
          call(1);
          pass(100);
          expect(ran()).toEqual([1]);
          pass(500);
          expect(ran()).toEqual([]);
        }),
    },
    {
      id: "createDebouncedCallback.maxWait.with-leading",
      says: "with leading, runs at maxWait the latest call that would be dropped",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { call, ran } = debouncedIn(env, { delay: 100, leading: true, maxWait: 200 });
          call(1);
          expect(ran()).toEqual([1]);
          for (const [ms, value] of [
            [50, 2],
            [70, 3],
            [70, 4],
          ]) {
            pass(ms);
            call(value);
          }
          expect(ran()).toEqual([]);
          pass(10);
          expect(ran()).toEqual([4]);
        }),
    },
    {
      id: "createDebouncedCallback.maxWait.nothing-waiting",
      says: "a maxWait that ends with no call waiting runs nothing and leaves the delay going, and the next call starts it again",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass }) => {
          const { call, ran } = debouncedIn(env, { delay: 100, leading: true, maxWait: 50 });
          call(1);
          pass(50);
          expect(ran()).toEqual([1]);
          pass(10);
          call(2);
          expect([ran(), call.isPending()]).toEqual([[], false]);
          env.flush();
          expect(call.isPending()).toBe(true);
          pass(49);
          expect(ran()).toEqual([]);
          pass(1);
          expect([ran(), call.isPending()]).toEqual([[2], false]);
          pass(100);
          expect(ran()).toEqual([]);
        }),
    },
    {
      id: "createDebouncedCallback.flush.runs-the-waiting-call",
      says: "flush runs the waiting call at once, one that leading would drop included, and only once",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const leading of [false, true]) {
          onAClock(env, ({ pass, running }) => {
            const { call, ran } = debouncedIn(env, { delay: 100, leading, maxWait: 200 });
            call(1);
            call(2);
            ran();
            call.flush();
            expect(ran()).toEqual([2]);
            expect(running()).toBe(0);
            call.flush();
            pass(500);
            expect(ran()).toEqual([]);
          });
        }
      },
    },
    {
      id: "createDebouncedCallback.flush.nothing-waiting",
      says: "flush with no call waiting runs nothing, and after a leading call it ends the delay",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass, running }) => {
          const { call, ran } = debouncedIn(env, { delay: 100, leading: true });
          call.flush();
          expect(ran()).toEqual([]);
          call(1);
          expect(ran()).toEqual([1]);
          call.flush();
          expect([ran(), running()]).toEqual([[], 0]);
          call(2);
          expect(ran()).toEqual([2]);
          pass(100);
          call.flush();
          expect(ran()).toEqual([]);
        }),
    },
    {
      id: "createDebouncedCallback.cancel.drops-the-waiting-call",
      says: "cancel drops the waiting call and its timers, so neither time nor flush runs it",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass, running }) => {
          const { call, ran } = debouncedIn(env, { delay: 100, maxWait: 200 });
          call(1);
          pass(50);
          call.cancel();
          call.cancel();
          expect(running()).toBe(0);
          call.flush();
          pass(500);
          expect(ran()).toEqual([]);
        }),
    },
    {
      id: "createDebouncedCallback.cancel.next-call-starts-again",
      says: "after cancel the next call is a first call, which leading runs at once and flush can run",
      status: "holds",
      env: "browser",
      check: (env) => {
        onAClock(env, ({ pass }) => {
          const { call, ran } = debouncedIn(env, 100);
          call(1);
          call.cancel();
          call(2);
          pass(100);
          expect(ran()).toEqual([2]);
          call.cancel();
          call(3);
          call.flush();
          expect(ran()).toEqual([3]);
        });
        onAClock(env, () => {
          const { call, ran } = debouncedIn(env, { delay: 100, leading: true });
          call(1);
          call(2);
          call.cancel();
          call(3);
          expect(ran()).toEqual([1, 3]);
        });
      },
    },
    {
      id: "createDebouncedCallback.isPending.follows-the-waiting-call",
      says: "isPending is an accessor that is true from the flush after a call that waits until that call runs or is dropped",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const end of ["time", "flush", "cancel"] as const) {
          onAClock(env, ({ pass }) => {
            const { call } = debouncedIn(env, 100);
            const ends = { time: () => pass(100), flush: call.flush, cancel: call.cancel };
            expect(call.isPending()).toBe(false);
            call(1);
            env.flush();
            expect(call.isPending()).toBe(true);
            ends[end]();
            env.flush();
            expect(call.isPending(), end).toBe(false);
          });
        }
        onAClock(env, ({ pass }) => {
          const { call } = debouncedIn(env, { delay: 100, leading: true });
          call(1);
          env.flush();
          expect(call.isPending()).toBe(false);
          call(2);
          env.flush();
          expect(call.isPending()).toBe(true);
          pass(100);
          expect(call.isPending()).toBe(false);
        });
      },
    },
    {
      id: "createDebouncedCallback.unmount.drops-the-waiting-call",
      says: "drops the waiting call when its owner is disposed",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAClock(env, ({ pass, running }) => {
          const { call, ran } = debouncedIn(env, 100);
          call(1);
          env.unmount();
          expect(running()).toBe(0);
          call(2);
          pass(500);
          expect(ran()).toEqual([]);
        }),
    },
    {
      id: "createDebouncedCallback.unmount.flushOnUnmount",
      says: "with flushOnUnmount, runs the waiting call once, right after the code that disposed its owner, which it may write state from",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [told, setTold] = env.createSignal(0);
        const call = env.mount(() =>
          env.library.createDebouncedCallback(setTold, { delay: 100_000, flushOnUnmount: true }),
        );
        call(1);
        call(2);
        env.unmount();
        await Promise.resolve();
        env.flush();
        expect(told()).toBe(2);
      },
    },
    {
      id: "createDebouncedCallback.unmount.commands-while-disposed",
      says: "a flush, a cancel or a call made in a cleanup beside the hook as its owner is disposed does nothing, so flushOnUnmount alone decides whether the waiting call runs",
      status: "holds",
      env: "browser",
      check: async (env) => {
        for (const flushOnUnmount of [false, true]) {
          for (const name of ["flush", "cancel", "call"] as const) {
            const ran: string[] = [];
            const call = env.mount(() => {
              const save = env.library.createDebouncedCallback(
                (value: string) => void ran.push(value),
                { delay: 100_000, flushOnUnmount },
              );
              onCleanup(name === "call" ? () => save("while disposed") : save[name]);
              return save;
            });
            call("waits");
            env.unmount();
            await Promise.resolve();
            expect([ran, call.isPending()], name).toEqual([flushOnUnmount ? ["waits"] : [], false]);
          }
        }
      },
    },
    {
      id: "createDebouncedCallback.unmount.nothing-waiting",
      says: "with flushOnUnmount, runs nothing when no call waits: none came, it ran, or leading ran it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const never = debouncedIn(env, { delay: 100, flushOnUnmount: true });
        const flushed = debouncedIn(env, { delay: 100, flushOnUnmount: true });
        const led = debouncedIn(env, { delay: 100, flushOnUnmount: true, leading: true });
        flushed.call(1);
        flushed.call.flush();
        led.call(1);
        expect([never.ran(), flushed.ran(), led.ran()]).toEqual([[], [1], [1]]);
        env.unmount();
        await Promise.resolve();
        expect([never.ran(), flushed.ran(), led.ran()]).toEqual([[], [], []]);
      },
    },
    {
      id: "createDebouncedCallback.server.does-nothing",
      says: "on the server a call, a flush and a cancel do nothing, isPending is false and no browser global is read",
      status: "holds",
      env: "server",
      check: (env) => {
        const ran: string[] = [];
        const { touched, seen } = readOnTheServer(env, (read) => {
          const call = env.library.createDebouncedCallback(() => ran.push("ran"), {
            delay: 100,
            leading: true,
            flushOnUnmount: true,
          });
          call();
          call.flush();
          call.cancel();
          read(call.isPending());
        });
        expect([touched, seen, ran]).toEqual([[], [false], []]);
      },
    },
  ],
};
