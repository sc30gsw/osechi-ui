import { expect } from "vite-plus/test";
import { fakeClock, onAFakeClock } from "#/spec/fake-clock.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { IntervalOptions, MaybeAccessor } from "#/src/index.ts";

function countingInterval(
  { library, mount }: PrimitiveBrowserEnv,
  interval: MaybeAccessor<number>,
  options?: IntervalOptions,
) {
  const ticks = { count: 0 };
  const commands = mount(() =>
    library.createInterval(
      () => {
        ticks.count += 1;
      },
      interval,
      options,
    ),
  );
  return { ticks, ...commands };
}

export const createIntervalSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createInterval.start.ticks",
      says: "is inactive until start, then calls the callback after each interval",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (_clock, passes) => {
          const { ticks, start, active } = countingInterval(env, 100);
          passes(500);
          expect([ticks.count, active()]).toEqual([0, false]);
          start();
          env.flush();
          passes(99);
          expect([ticks.count, active()]).toEqual([0, true]);
          passes(1);
          passes(200);
          expect([ticks.count, active()]).toEqual([3, true]);
        }),
    },
    {
      id: "createInterval.start.keeps-what-runs",
      says: "does nothing on a start while it runs, so the next call comes when it was due",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (clock, passes) => {
          const { start } = countingInterval(env, 100);
          start();
          passes(60);
          start();
          expect(clock.waits()).toEqual([40]);
        }),
    },
    {
      id: "createInterval.stop.stops",
      says: "stops on stop, and stays stopped on another",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (_clock, passes) => {
          const { ticks, start, stop, active } = countingInterval(env, 100);
          start();
          passes(100);
          stop();
          stop();
          passes(500);
          expect([ticks.count, active()]).toEqual([1, false]);
        }),
    },
    {
      id: "createInterval.toggle.flips",
      says: "starts on a toggle while it is stopped, and stops on one while it runs",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (_clock, passes) => {
          const { ticks, toggle, active } = countingInterval(env, 100);
          const seen = [1, 2, 3].map(() => {
            toggle();
            passes(100);
            return [ticks.count, active()];
          });
          expect(seen).toEqual([
            [1, true],
            [1, false],
            [2, true],
          ]);
        }),
    },
    {
      id: "createInterval.commands.same-tick",
      says: "decides each command on the ones before it in the same tick, and leaves no second interval running",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (clock) => {
          const { start, stop, toggle, active } = countingInterval(env, 100);
          start();
          stop();
          start();
          stop();
          env.flush();
          expect([clock.waits(), active()]).toEqual([[], false]);
          toggle();
          toggle();
          toggle();
          env.flush();
          expect([clock.waits(), active()]).toEqual([[100], true]);
        }),
    },
    {
      id: "createInterval.callback.latest-value",
      says: "runs a callback that reads a signal with the signal's value at that time, and keeps its rhythm",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (clock, passes) => {
          const [name, setName] = env.createSignal("first");
          const heard: string[] = [];
          const { start } = env.mount(() =>
            env.library.createInterval(() => heard.push(name()), 100),
          );
          start();
          passes(50);
          setName("second");
          env.flush();
          expect(clock.waits()).toEqual([50]);
          passes(50);
          expect(heard).toEqual(["second"]);
        }),
    },
    {
      id: "createInterval.callback.stops-it",
      says: "stops for good when the callback calls stop",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (_clock, passes) => {
          const calls: string[] = [];
          const countdown = env.mount(() => {
            const interval = env.library.createInterval(() => {
              calls.push("tick");
              if (calls.length === 2) interval.stop();
            }, 100);
            return interval;
          });
          countdown.start();
          passes(1000);
          expect([calls.length, countdown.active()]).toEqual([2, false]);
        }),
    },
    {
      id: "createInterval.interval.restarts-what-runs",
      says: "waits one whole new interval from a change of the interval while it runs, and stays active",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (clock, passes) => {
          const [interval, setInterval] = env.createSignal(100);
          const { ticks, start, active } = countingInterval(env, interval);
          start();
          passes(60);
          setInterval(300);
          env.flush();
          expect([clock.waits(), active()]).toEqual([[300], true]);
          passes(600);
          expect(ticks.count).toBe(2);
        }),
    },
    {
      id: "createInterval.interval.starts-nothing-stopped",
      says: "starts nothing when the interval changes while it is stopped, with autoInvoke on too, and uses the new one from the next start",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (clock) => {
          const [interval, setInterval] = env.createSignal(100);
          const { start, stop } = countingInterval(env, interval, { autoInvoke: true });
          stop();
          setInterval(300);
          env.flush();
          expect(clock.waits()).toEqual([]);
          start();
          expect(clock.waits()).toEqual([300]);
        }),
    },
    {
      id: "createInterval.autoInvoke.starts",
      says: "starts on its own with autoInvoke on, and not with it off or left out",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (_clock, passes) => {
          const seen = [{ autoInvoke: true }, { autoInvoke: false }, {}, undefined].map(
            (options) => {
              const { ticks, active } = countingInterval(env, 100, options);
              passes(100);
              const now = [ticks.count, active()];
              env.unmount();
              return now;
            },
          );
          expect(seen).toEqual([
            [1, true],
            [0, false],
            [0, false],
            [0, false],
          ]);
        }),
    },
    {
      id: "createInterval.lifecycle.dispose",
      says: "stops once its reactive owner is disposed, and starts nothing after",
      status: "holds",
      env: "browser",
      check: (env) => {
        const clock = fakeClock(env.replaced);
        try {
          const { ticks, start, toggle } = countingInterval(env, 100);
          start();
          env.unmount();
          start();
          toggle();
          clock.advance(500);
          expect([clock.waits(), ticks.count]).toEqual([[], 0]);
        } finally {
          clock.restore();
        }
      },
    },
    {
      id: "createInterval.server.inactive",
      says: "is inactive on the server, with autoInvoke on and after start, and reads no browser global",
      status: "holds",
      env: "server",
      check: (env) => {
        const { touched, seen } = readOnTheServer(env, (see) => {
          const { start, active } = env.library.createInterval(() => undefined, 100, {
            autoInvoke: true,
          });
          start();
          see(active());
        });
        expect([touched, seen]).toEqual([[], [false]]);
      },
    },
  ],
};
