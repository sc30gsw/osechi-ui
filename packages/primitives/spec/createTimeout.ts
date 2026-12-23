import { expect } from "vite-plus/test";
import { fakeClock, onAFakeClock } from "#/spec/fake-clock.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { MaybeAccessor } from "#/src/index.ts";

type Heard = (string | undefined)[];

function recordingTimeout(
  { library, mount }: PrimitiveBrowserEnv,
  delay: MaybeAccessor<number>,
  options?: { autoInvoke?: MaybeAccessor<boolean> },
) {
  const heard: Heard = [];
  const timeout = mount(() =>
    library.createTimeout((name?: string) => heard.push(name), delay, options),
  );
  return { heard, ...timeout };
}

export const createTimeoutSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createTimeout.start.calls-once",
      says: "waits for start, then calls the callback once when the delay has passed",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (clock, passes) => {
          const { heard, start } = recordingTimeout(env, 100);
          passes(500);
          expect([heard, clock.waits()]).toEqual([[], []]);
          start();
          passes(99);
          expect(heard).toHaveLength(0);
          passes(1);
          passes(500);
          expect(heard).toEqual([undefined]);
        }),
    },
    {
      id: "createTimeout.start.passes-arguments",
      says: "gives the callback what start was given, and ignores another start while one waits",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (clock, passes) => {
          const { heard, start } = recordingTimeout(env, 100);
          start("first");
          passes(60);
          start("second");
          expect(clock.waits()).toEqual([40]);
          passes(500);
          expect(heard).toEqual(["first"]);
        }),
    },
    {
      id: "createTimeout.start.from-the-callback",
      says: "starts the next timeout from the callback, which clear can then cancel",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (_clock, passes) => {
          const { library, mount } = env;
          const heard: number[] = [];
          const chained = mount(() => {
            const timeout = library.createTimeout((count: number) => {
              heard.push(count);
              timeout.clear();
              timeout.start(count + 1);
            }, 100);
            return timeout;
          });
          chained.start(1);
          passes(200);
          expect(heard).toEqual([1, 2]);
          chained.clear();
          passes(500);
          expect(heard).toEqual([1, 2]);
        }),
    },
    {
      id: "createTimeout.start.after-a-throw",
      says: "can start again after its callback threw",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (_clock, passes) => {
          const { library, mount } = env;
          const calls: string[] = [];
          const { start } = mount(() =>
            library.createTimeout((name: string) => {
              calls.push(name);
              if (name === "throws") throw new Error("the callback failed");
            }, 100),
          );
          start("throws");
          expect(() => passes(100)).toThrow("the callback failed");
          start("runs");
          passes(100);
          expect(calls).toEqual(["throws", "runs"]);
        }),
    },
    {
      id: "createTimeout.clear.cancels",
      says: "cancels the timeout that waits on clear, does nothing when none waits, and can start again",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (_clock, passes) => {
          const { heard, start, clear } = recordingTimeout(env, 100);
          clear();
          start("cleared");
          clear();
          passes(500);
          expect(heard).toHaveLength(0);
          start("kept");
          passes(100);
          expect(heard).toEqual(["kept"]);
        }),
    },
    {
      id: "createTimeout.autoInvoke.starts",
      says: "starts on its own, with no arguments, with autoInvoke on, and not with it off or left out",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (_clock, passes) => {
          const heardWith = [{ autoInvoke: true }, { autoInvoke: false }, {}, undefined].map(
            (options) => {
              const { heard } = recordingTimeout(env, 100, options);
              passes(100);
              env.unmount();
              return heard;
            },
          );
          expect(heardWith).toEqual([[undefined], [], [], []]);
        }),
    },
    {
      id: "createTimeout.autoInvoke.read-when-the-delay-changes",
      says: "reads autoInvoke again when the delay changes, and not before",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (clock) => {
          const [delay, setDelay] = env.createSignal(100);
          const [autoInvoke, setAutoInvoke] = env.createSignal(false);
          recordingTimeout(env, delay, { autoInvoke });
          setAutoInvoke(true);
          env.flush();
          expect(clock.waits()).toEqual([]);
          setDelay(200);
          env.flush();
          expect(clock.waits()).toEqual([200]);
          setAutoInvoke(false);
          setDelay(300);
          env.flush();
          expect(clock.waits()).toEqual([]);
        }),
    },
    {
      id: "createTimeout.autoInvoke.keeps-what-start-began",
      says: "with autoInvoke off since the mount, keeps the wait that start began at the first change of the delay after autoInvoke is turned on, and waits the new delay from the next change",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (clock, passes) => {
          const [delay, setDelay] = env.createSignal(100);
          const [autoInvoke, setAutoInvoke] = env.createSignal(false);
          const { heard, start } = recordingTimeout(env, delay, { autoInvoke });
          start("by hand");
          setAutoInvoke(true);
          setDelay(200);
          env.flush();
          expect(clock.waits()).toEqual([100]);
          setDelay(300);
          env.flush();
          expect(clock.waits()).toEqual([300]);
          passes(300);
          expect(heard).toEqual([undefined]);
        }),
    },
    {
      id: "createTimeout.delay.keeps-what-waits",
      says: "leaves a waiting timeout as it is when the delay changes, and gives the next one the new delay",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (clock, passes) => {
          const [delay, setDelay] = env.createSignal(100);
          const { heard, start } = recordingTimeout(env, delay);
          start("old delay");
          setDelay(200);
          env.flush();
          passes(100);
          expect(heard).toEqual(["old delay"]);
          start("new delay");
          expect(clock.waits()).toEqual([200]);
        }),
    },
    {
      id: "createTimeout.delay.restarts-with-autoInvoke",
      says: "waits the whole new delay from the change with autoInvoke on, and starts again after it has ended",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (_clock, passes) => {
          const [delay, setDelay] = env.createSignal(100);
          const { heard } = recordingTimeout(env, delay, { autoInvoke: true });
          passes(50);
          setDelay(200);
          env.flush();
          passes(199);
          expect(heard).toHaveLength(0);
          passes(1);
          expect(heard).toHaveLength(1);
          setDelay(50);
          env.flush();
          passes(50);
          expect(heard).toHaveLength(2);
        }),
    },
    {
      id: "createTimeout.callback.latest-value",
      says: "runs a callback that reads a signal with the signal's value at that time",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (_clock, passes) => {
          const { library, mount, createSignal } = env;
          const [name, setName] = createSignal("first");
          const heard: string[] = [];
          const { start } = mount(() => library.createTimeout(() => heard.push(name()), 100));
          start();
          setName("second");
          env.flush();
          passes(100);
          expect(heard).toEqual(["second"]);
        }),
    },
    {
      id: "createTimeout.lifecycle.dispose",
      says: "cancels what waits once its reactive owner is disposed, and starts nothing after",
      status: "holds",
      env: "browser",
      check: (env) => {
        const clock = fakeClock(env.replaced);
        try {
          const { heard, start } = recordingTimeout(env, 100);
          start();
          env.unmount();
          expect(clock.waits()).toEqual([]);
          start();
          clock.advance(500);
          expect(heard).toHaveLength(0);
        } finally {
          clock.restore();
        }
      },
    },
    {
      id: "createTimeout.server.starts-nothing",
      says: "schedules nothing on the server, with autoInvoke on or by a command, and reads no browser global",
      status: "holds",
      env: "server",
      check: (env) => {
        const { touched } = readOnTheServer(env, () => {
          const { start, clear } = env.library.createTimeout(() => undefined, 100, {
            autoInvoke: true,
          });
          start();
          clear();
        });
        expect(touched).toEqual([]);
      },
    },
  ],
};
