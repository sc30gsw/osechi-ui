import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { optionsThatLoad, withHeldTimers } from "#/spec/gestures.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { HoldRepeatOptions, HoldRepeatReturn } from "#/src/index.ts";

type Held = HoldRepeatReturn & {
  readonly calls: string[];
  readonly passes: (milliseconds: number) => void;
  readonly waiting: () => number;
};

function holding(
  { library, mount, replaced }: PrimitiveBrowserEnv,
  options: HoldRepeatOptions | undefined,
  run: (held: Held) => void,
  inside: (held: HoldRepeatReturn, runs: number) => void = () => undefined,
): void {
  withHeldTimers(replaced, (passes, waiting) => {
    const calls: string[] = [];
    const hold: HoldRepeatReturn = mount(() =>
      library.createHoldRepeat(
        () => {
          calls.push("run");
          inside(hold, calls.filter((call) => call === "run").length);
        },
        options && {
          onStart: () => calls.push("start"),
          onStop: () => calls.push("stop"),
          ...options,
        },
      ),
    );
    run({ ...hold, calls, passes, waiting });
  });
}

export const createHoldRepeatSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createHoldRepeat.start.once",
      says: "runs the callback once for each start without options, and with delay or interval alone",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const options of [undefined, { delay: 10 }, { interval: 10 }]) {
          holding(env, options, ({ start, stop, calls, passes }) => {
            start();
            passes(1000);
            expect(calls.filter((call) => call === "run")).toEqual(["run"]);
            stop();
          });
        }
      },
    },
    {
      id: "createHoldRepeat.repeat.delay-then-interval",
      says: "runs the callback at once, again after delay, and then every interval",
      status: "holds",
      env: "browser",
      check: (env) =>
        holding(env, { delay: 400, interval: 100 }, ({ start, calls, passes }) => {
          start();
          expect(calls).toEqual(["start", "run"]);
          passes(399);
          expect(calls).toEqual(["start", "run"]);
          passes(1);
          expect(calls).toEqual(["start", "run", "run"]);
          passes(99);
          expect(calls).toEqual(["start", "run", "run"]);
          passes(1);
          passes(100);
          expect(calls).toEqual(["start", "run", "run", "run", "run"]);
        }),
    },
    {
      id: "createHoldRepeat.repeat.interval-of-the-count",
      says: "asks an interval function how long to wait with how many times the hold has run, and counts from one again in the next hold",
      status: "holds",
      env: "browser",
      check: (env) => {
        const interval = (count: number) => 100 - count * 20;
        holding(env, { delay: 50, interval }, ({ start, stop, calls, passes }) => {
          for (const _ of [1, 2]) {
            calls.length = 0;
            start();
            passes(50);
            passes(59);
            expect(calls).toEqual(["start", "run", "run"]);
            passes(1);
            passes(40);
            expect(calls).toEqual(["start", "run", "run", "run", "run"]);
            stop();
          }
        });
      },
    },
    {
      id: "createHoldRepeat.stop.ends",
      says: "runs nothing after stop, and calls onStop once for each hold",
      status: "holds",
      env: "browser",
      check: (env) =>
        holding(env, { delay: 10, interval: 10 }, ({ start, stop, calls, passes }) => {
          stop();
          expect(calls).toEqual([]);
          start();
          stop();
          stop();
          passes(1000);
          expect(calls).toEqual(["start", "run", "stop"]);
        }),
    },
    {
      id: "createHoldRepeat.start.again",
      says: "a start during a hold begins a new one, whose delay starts over",
      status: "holds",
      env: "browser",
      check: (env) =>
        holding(env, { delay: 100, interval: 10 }, ({ start, calls, passes, waiting }) => {
          start();
          passes(60);
          start();
          passes(60);
          expect([calls, waiting()]).toEqual([["start", "run", "start", "run"], 1]);
          passes(40);
          expect(calls).toEqual(["start", "run", "start", "run", "run"]);
        }),
    },
    {
      id: "createHoldRepeat.callback.stops",
      says: "a stop inside the callback ends the hold, at the first run and at a later one",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const last of [1, 3]) {
          holding(
            env,
            { delay: 10, interval: 10 },
            ({ start, calls, passes, waiting }) => {
              start();
              for (const _ of [1, 2, 3, 4]) passes(10);
              expect([calls.filter((call) => call === "run").length, waiting()]).toEqual([last, 0]);
              expect(calls.at(-1)).toBe("stop");
            },
            ({ stop }, runs) => {
              if (runs === last) stop();
            },
          );
        }
      },
    },
    {
      id: "createHoldRepeat.start.ended-by-on-start",
      says: "runs the callback no more once onStart stops the hold or disposes the owner, and once when it starts another",
      status: "holds",
      env: "browser",
      check: (env) => {
        const ends = [
          { by: (hold: HoldRepeatReturn) => hold.stop(), told: ["start", "stop"], left: 0 },
          {
            by: (hold: HoldRepeatReturn) => hold.start(),
            told: ["start", "start", "run"],
            left: 1,
          },
          { by: () => env.unmount(), told: ["start"], left: 0 },
        ];
        for (const { by, told, left } of ends) {
          const made: { calls: string[]; hold?: HoldRepeatReturn } = { calls: [] };
          const onStart = () => {
            made.calls.push("start");
            const { hold } = made;
            delete made.hold;
            if (hold) by(hold);
          };
          holding(env, { delay: 10, interval: 10, onStart }, (hold) => {
            Object.assign(made, { calls: hold.calls, hold });
            hold.start();
            expect([hold.calls, hold.waiting()]).toEqual([told, left]);
          });
        }
      },
    },
    {
      id: "createHoldRepeat.interval.stops",
      says: "waits for nothing when the function given as interval stops the hold",
      status: "holds",
      env: "browser",
      check: (env) => {
        const made: { stop: () => void } = { stop: () => undefined };
        const interval = (count: number) => {
          if (count === 2) made.stop();
          return 10;
        };
        holding(env, { delay: 10, interval }, ({ start, stop, calls, passes, waiting }) => {
          made.stop = stop;
          start();
          passes(10);
          expect([calls, waiting()]).toEqual([["start", "run", "run", "stop"], 0]);
        });
      },
    },
    {
      id: "createHoldRepeat.callback.starts",
      says: "a start inside the callback leaves one hold that repeats, and not two",
      status: "holds",
      env: "browser",
      check: (env) =>
        holding(
          env,
          { delay: 10, interval: 10 },
          ({ start, stop, calls, passes, waiting }) => {
            start();
            passes(10);
            expect([calls, waiting()]).toEqual([["start", "run", "run", "start", "run"], 1]);
            stop();
            passes(100);
            expect(calls.at(-1)).toBe("stop");
          },
          ({ start }, runs) => {
            if (runs === 2) start();
          },
        ),
    },
    {
      id: "createHoldRepeat.callback.throws",
      says: "a callback that throws at start ends the repeats, its error reaches the caller, and stop still calls onStop",
      status: "holds",
      env: "browser",
      check: (env) =>
        holding(
          env,
          { delay: 10, interval: 10 },
          ({ start, stop, calls, passes }) => {
            expect(start).toThrow("no more");
            passes(1000);
            stop();
            expect(calls).toEqual(["start", "run", "stop"]);
          },
          () => {
            throw new Error("no more");
          },
        ),
    },
    {
      id: "createHoldRepeat.options.live",
      says: "reads delay and interval after each run, so a hold repeats faster, stops repeating or keeps its wait as they change",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [interval, setInterval] = env.createSignal<number | undefined>(100);
        holding(env, { delay: 10, interval }, ({ start, calls, passes }) => {
          start();
          passes(10);
          setInterval(20);
          env.flush();
          passes(20);
          expect(calls).toEqual(["start", "run", "run"]);
          passes(80);
          expect(calls).toEqual(["start", "run", "run", "run"]);
          passes(20);
          expect(calls).toEqual(["start", "run", "run", "run", "run"]);
          setInterval(undefined);
          env.flush();
          passes(20);
          passes(1000);
          expect(calls).toEqual(["start", "run", "run", "run", "run", "run"]);
        });
      },
    },
    {
      id: "createHoldRepeat.options.no-interval-from-an-accessor",
      says: "does not repeat with an interval accessor that gives undefined",
      status: "holds",
      env: "browser",
      check: (env) =>
        holding(env, { delay: 10, interval: () => undefined }, ({ start, calls, passes }) => {
          start();
          passes(1000);
          expect(calls).toEqual(["start", "run"]);
        }),
    },
    {
      id: "createHoldRepeat.options.loading",
      says: "runs once while delay is loading, and repeats once it has loaded",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { later, load } = optionsThatLoad(env.flush);
        const calls: string[] = [];
        const { start, stop } = env.mount(() =>
          env.library.createHoldRepeat(() => calls.push("run"), { delay: later(10), interval: 10 }),
        );
        withHeldTimers(env.replaced, (passes) => {
          start();
          passes(1000);
        });
        expect(calls).toEqual(["run"]);
        await load();
        withHeldTimers(env.replaced, (passes) => {
          start();
          passes(10);
          stop();
        });
        expect(calls).toEqual(["run", "run", "run"]);
      },
    },
    {
      id: "createHoldRepeat.lifecycle.dispose",
      says: "runs nothing and calls no onStop once its owner is disposed, during a hold too, and start does nothing then",
      status: "holds",
      env: "browser",
      check: (env) =>
        holding(env, { delay: 10, interval: 10 }, ({ start, calls, passes, waiting }) => {
          start();
          env.unmount();
          start();
          passes(1000);
          expect([calls, waiting()]).toEqual([["start", "run"], 0]);
        }),
    },
    {
      id: "createHoldRepeat.lifecycle.dispose-inside",
      says: "waits for nothing when the callback itself disposes the owner",
      status: "holds",
      env: "browser",
      check: (env) =>
        holding(
          env,
          { delay: 10, interval: 10 },
          ({ start, calls, waiting }) => {
            start();
            expect([calls, waiting()]).toEqual([["start", "run"], 0]);
          },
          () => env.unmount(),
        ),
    },
    {
      id: "createHoldRepeat.server.nothing",
      says: "does nothing on the server, and reads no browser resource there",
      status: "holds",
      env: "server",
      check: (env) => {
        const calls: string[] = [];
        const { touched } = readOnTheServer(env, () => {
          const { start, stop } = env.library.createHoldRepeat(() => calls.push("run"), {
            delay: 10,
            interval: 10,
          });
          start();
          stop();
        });
        expect([touched, calls]).toEqual([[], []]);
      },
    },
  ],
};
