import { insert, render } from "@solidjs/web";
import { createComponent, createMemo, Loading, NotReadyError, onCleanup } from "solid-js";
import { expect, vi } from "vite-plus/test";
import { atNewYear, newYear } from "#/spec/countdown-checks.ts";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { readOnTheServer } from "#/spec/server.ts";

export const createCountdownSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createCountdown.start.by-hand",
      says: "without a targetDate it waits at countStart until start is called, then counts down by interval, 1000 ms by default, and tells onTick each count",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const byDefault = counted({ countStart: 3000 });
          const bySteps = counted({ countStart: 3000, interval: 500 });
          passes(1500);
          expect([byDefault.read(), byDefault.calls]).toEqual([[3000, false], []]);
          byDefault.start();
          bySteps.start();
          expect(byDefault.read()).toEqual([3000, true]);
          passes(1000);
          expect([byDefault.read(), byDefault.calls]).toEqual([[2000, true], ["2000"]]);
          expect(bySteps.calls).toEqual(["2500", "2000"]);
          passes(1000);
          expect(byDefault.calls).toEqual(["2000", "1000"]);
        }),
    },
    {
      id: "createCountdown.start.by-itself",
      says: "with autoStart true it starts by itself from countStart",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const countdown = counted({ countStart: 3000, autoStart: true });
          expect(countdown.read()).toEqual([3000, true]);
          passes(1000);
          expect(countdown.read()).toEqual([2000, true]);
        }),
    },
    {
      id: "createCountdown.start.while-running",
      says: "start does nothing while it runs",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const countdown = counted({ countStart: 5000, autoStart: true });
          passes(2500);
          countdown.start();
          passes(500);
          expect([countdown.read(), countdown.calls]).toEqual([
            [2000, true],
            ["4000", "3000", "2000"],
          ]);
        }),
    },
    {
      id: "createCountdown.start.after-zero",
      says: "start counts again from the countStart of now once the count is 0, after a paused run too",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const [from, setFrom] = env.createSignal(5000);
          const countdown = counted({ countStart: from, autoStart: true });
          passes(3000);
          countdown.stop();
          countdown.start();
          setFrom(8000);
          env.flush();
          passes(2000);
          expect(countdown.read()).toEqual([0, false]);
          countdown.start();
          expect(countdown.read()).toEqual([8000, true]);
          passes(1000);
          expect(countdown.read()).toEqual([7000, true]);
        }),
    },
    {
      id: "createCountdown.start.with-no-time-left",
      says: "start with no time left completes at once, and calls onComplete no second time until it has run again",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted }) => {
          const past = counted({ targetDate: newYear - 1000 });
          const zero = counted({ countStart: 0 });
          const negative = counted({ countStart: -500 });
          expect([past.calls, zero.calls, negative.read()]).toEqual([["complete"], [], [0, false]]);
          for (const countdown of [past, zero]) {
            countdown.start();
            countdown.start();
            expect([countdown.calls, countdown.read()]).toEqual([["complete"], [0, false]]);
          }
        }),
    },
    {
      id: "createCountdown.start.from-on-complete",
      says: "a start in onComplete counts countStart again, tick by tick",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const loop: { start: () => void } = { start: () => undefined };
          const countdown = counted({
            countStart: 2000,
            autoStart: true,
            onComplete: () => loop.start(),
          });
          loop.start = countdown.start;
          passes(5000);
          expect(countdown.calls).toEqual([
            "1000",
            "0",
            "complete",
            "1000",
            "0",
            "complete",
            "1000",
          ]);
          expect(countdown.read()).toEqual([1000, true]);
        }),
    },
    {
      id: "createCountdown.stop.exact",
      says: "stop leaves the exact time left, which start goes on from, a whole interval to the next tick",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const countdown = counted({ countStart: 5000, autoStart: true });
          passes(1500);
          expect(countdown.read()).toEqual([4000, true]);
          countdown.stop();
          expect(countdown.read()).toEqual([3500, false]);
          passes(5000);
          expect(countdown.read()).toEqual([3500, false]);
          countdown.start();
          passes(1000);
          expect([countdown.read(), countdown.calls]).toEqual([
            [2500, true],
            ["4000", "2500"],
          ]);
        }),
    },
    {
      id: "createCountdown.stop.then-start-at-once",
      says: "a stop and a start in one tick plan the next tick a whole interval later",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ passes }) => {
          const counts: number[] = [];
          const countdown = env.mount(() =>
            env.library.createCountdown({
              countStart: 5000,
              autoStart: true,
              onTick: (count) => counts.push(count),
            }),
          );
          passes(1500);
          countdown.stop();
          countdown.start();
          passes(999);
          expect(counts).toEqual([4000]);
          passes(1);
          expect(counts).toEqual([4000, 2500]);
        }),
    },
    {
      id: "createCountdown.reset.count-start",
      says: "reset stops it at countStart, and a start after it counts the whole time again, in the same tick too",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const countdown = counted({ countStart: 5000, autoStart: true });
          passes(2000);
          countdown.reset();
          expect(countdown.read()).toEqual([5000, false]);
          const again = env.mount(() =>
            env.library.createCountdown({ countStart: 5000, autoStart: true }),
          );
          passes(2000);
          again.reset();
          again.start();
          env.flush();
          expect([again.count(), again.running()]).toEqual([5000, true]);
          passes(1000);
          expect(again.count()).toBe(4000);
        }),
    },
    {
      id: "createCountdown.complete.once",
      says: "at 0 it stops, after a last onTick with 0, and calls onComplete once",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const countdown = counted({ countStart: 2000, autoStart: true });
          passes(3000);
          expect([countdown.read(), countdown.calls]).toEqual([
            [0, false],
            ["1000", "0", "complete"],
          ]);
          passes(2000);
          expect(countdown.calls).toEqual(["1000", "0", "complete"]);
        }),
    },
    {
      id: "createCountdown.complete.stop-in-the-last-tick",
      says: "stop in the onTick of the last tick leaves the count at 0, and onComplete is called once",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const held: { stop: () => void } = { stop: () => undefined };
          const countdown = counted({
            targetDate: newYear + 1500,
            interval: 500,
            onTick: (count) => {
              if (count === 0) held.stop();
            },
          });
          held.stop = countdown.stop;
          passes(1500);
          expect([countdown.read(), countdown.calls]).toEqual([
            [0, false],
            ["1000", "500", "0", "complete"],
          ]);
        }),
    },
    {
      id: "createCountdown.complete.new-target-in-the-last-tick",
      says: "an onTick that gives it another targetDate in the last tick goes on to that date, with onComplete called there alone, while a date in the past, no date or another interval completes it at once",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const [date, setDate] = env.createSignal(newYear + 1000);
          const [interval, setInterval] = env.createSignal(1000);
          const moved = counted({
            targetDate: date,
            onTick: () => setDate(newYear + 3000),
          });
          const [past, setPast] = env.createSignal(newYear + 1000);
          const movedBack = counted({
            targetDate: past,
            onTick: () => setPast(newYear - 1000),
          });
          const retimed = counted({
            countStart: 1000,
            autoStart: true,
            interval,
            onTick: () => setInterval(500),
          });
          const [removed, setRemoved] = env.createSignal<number | undefined>(newYear + 1000);
          const dateless = counted({
            targetDate: removed,
            countStart: 5000,
            onTick: () => setRemoved(undefined),
          });
          passes(1000);
          expect(dateless.calls).toEqual(["0", "complete"]);
          expect([movedBack.read(), movedBack.calls]).toEqual([
            [0, false],
            ["0", "complete"],
          ]);
          expect([moved.read(), moved.calls]).toEqual([[2000, true], ["0"]]);
          expect(retimed.calls).toEqual(["0", "complete"]);
          passes(2000);
          expect(moved.calls).toEqual(["0", "1000", "0", "complete"]);
        }),
    },
    {
      id: "createCountdown.tick.late-near-the-end",
      says: "a late tick whose nearest interval is the end gives one interval more, and it completes at the end and not before",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes, clockJumps }) => {
          const toDate = counted({ targetDate: newYear + 2000 });
          const fromStart = counted({ countStart: 1800, autoStart: true });
          clockJumps(600);
          passes(1000);
          expect([toDate.read(), fromStart.read()]).toEqual([
            [1000, true],
            [800, true],
          ]);
          passes(200);
          expect(fromStart.calls).toEqual(["800", "0", "complete"]);
          expect(toDate.calls).toEqual(["1000"]);
          passes(200);
          expect(toDate.calls).toEqual(["1000", "0", "complete"]);
        }),
    },
    {
      id: "createCountdown.interval.long",
      says: "waits a whole interval that is longer than one timer can hold, 2147483647 ms, and waits longer when the clock is set back meanwhile",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes, clockJumps }) => {
          const longest = 2_147_483_647;
          const interval = longest + 5000;
          const countdown = counted({ countStart: 2 * interval, interval, autoStart: true });
          passes(interval - 1);
          expect(countdown.calls).toEqual([]);
          passes(1);
          expect(countdown.calls).toEqual([`${interval}`]);
          passes(longest);
          clockJumps(-500);
          passes(5499);
          expect(countdown.calls).toEqual([`${interval}`]);
          passes(1);
          expect(countdown.calls).toEqual([`${interval}`, "0", "complete"]);
        }),
    },
    {
      id: "createCountdown.interval.not-finite",
      says: "takes an interval of NaN or Infinity as 1000 ms, and waits for the end with one longer than the whole time",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const each = [Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_VALUE].map((interval) =>
            counted({ countStart: 2000, autoStart: true, interval }),
          );
          passes(1999);
          expect(each.map(({ calls }) => calls)).toEqual([["1000"], ["1000"], []]);
          passes(1);
          expect(each[2].calls).toEqual(["0", "complete"]);
        }),
    },
    {
      id: "createCountdown.tick.short-last-one",
      says: "the last tick comes at the end, not an interval after the one before it",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const countdown = counted({ countStart: 2500, autoStart: true });
          passes(2000);
          expect(countdown.calls).toEqual(["1500", "500"]);
          passes(500);
          expect(countdown.calls).toEqual(["1500", "500", "0", "complete"]);
        }),
    },
    {
      id: "createCountdown.tick.late",
      says: "a tick that comes late gives the count of the nearest interval, never the same count twice, and the next one is on time",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes, clockJumps }) => {
          const toDate = counted({ targetDate: newYear + 5000 });
          const fromStart = counted({ countStart: 5500, autoStart: true });
          clockJumps(3);
          passes(1000);
          expect([toDate.calls, fromStart.calls]).toEqual([["4000"], ["4500"]]);
          clockJumps(600);
          passes(997);
          expect([toDate.calls, fromStart.calls]).toEqual([
            ["4000", "2000"],
            ["4500", "2500"],
          ]);
          passes(1400);
          expect(toDate.calls).toEqual(["4000", "2000", "1000"]);
          expect(fromStart.calls).toEqual(["4500", "2500", "1500"]);
          clockJumps(60_000);
          passes(1000);
          expect(toDate.calls).toEqual(["4000", "2000", "1000", "0", "complete"]);
          expect(fromStart.calls).toEqual(["4500", "2500", "1500", "0", "complete"]);
        }),
    },
    {
      id: "createCountdown.target.counts-to-it",
      says: "with a targetDate it starts by itself, gives the time until it, and completes when it is reached",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const countdown = counted({ targetDate: new Date(newYear + 3000) });
          expect(countdown.read()).toEqual([3000, true]);
          passes(2000);
          expect(countdown.read()).toEqual([1000, true]);
          passes(1000);
          expect([countdown.read(), countdown.calls]).toEqual([
            [0, false],
            ["2000", "1000", "0", "complete"],
          ]);
        }),
    },
    {
      id: "createCountdown.target.forms",
      says: "a targetDate is a Date, a number of milliseconds or a date string",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted }) => {
          const forms = [new Date(newYear + 5000), newYear + 5000, "2026-01-01T00:00:05.000Z"];
          expect(forms.map((targetDate) => counted({ targetDate }).read())).toEqual([
            [5000, true],
            [5000, true],
            [5000, true],
          ]);
        }),
    },
    {
      id: "createCountdown.target.grid",
      says: "ticks to a targetDate fall a whole number of intervals before it, and the first count is rounded up to one",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const countdown = counted({ targetDate: newYear + 2400 });
          expect(countdown.read()).toEqual([3000, true]);
          passes(399);
          expect(countdown.calls).toEqual([]);
          passes(1);
          expect(countdown.calls).toEqual(["2000"]);
          passes(2000);
          expect(countdown.calls).toEqual(["2000", "1000", "0", "complete"]);
        }),
    },
    {
      id: "createCountdown.target.by-hand",
      says: "with autoStart false it shows the exact time left and waits for start",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const countdown = counted({ targetDate: newYear + 10_500, autoStart: false });
          expect(countdown.read()).toEqual([10_500, false]);
          passes(2500);
          expect(countdown.read()).toEqual([10_500, false]);
          countdown.start();
          expect(countdown.read()).toEqual([8000, true]);
          passes(1000);
          expect(countdown.read()).toEqual([7000, true]);
        }),
    },
    {
      id: "createCountdown.target.reset",
      says: "reset with a targetDate stops it at the time left until the date",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const countdown = counted({ targetDate: newYear + 10_000 });
          passes(3000);
          countdown.reset();
          expect(countdown.read()).toEqual([7000, false]);
          passes(2000);
          expect(countdown.read()).toEqual([7000, false]);
          countdown.reset();
          expect(countdown.read()).toEqual([5000, false]);
        }),
    },
    {
      id: "createCountdown.target.changes",
      says: "a new targetDate moves a running countdown to it, starts a stopped one, and completes it when the date is past",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const [date, setDate] = env.createSignal<number | undefined>(undefined);
          const moved = (to: number) => {
            setDate(to);
            env.flush();
          };
          const countdown = counted({ targetDate: date });
          const byHand = counted({ targetDate: date, autoStart: false });
          expect(countdown.read()).toEqual([0, false]);
          moved(newYear + 3000);
          expect([countdown.read(), byHand.read()]).toEqual([
            [3000, true],
            [3000, false],
          ]);
          moved(newYear + 10_000);
          expect(countdown.read()).toEqual([10_000, true]);
          passes(1000);
          expect(countdown.calls).toEqual(["9000"]);
          moved(newYear - 1000);
          expect([countdown.read(), countdown.calls]).toEqual([
            [0, false],
            ["9000", "complete"],
          ]);
        }),
    },
    {
      id: "createCountdown.target.removed",
      says: "taking the targetDate away stops it at countStart, from which start then counts",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const [date, setDate] = env.createSignal<number | undefined>(newYear + 30_000);
          const countdown = counted({ targetDate: date, countStart: 8000 });
          expect(countdown.read()).toEqual([30_000, true]);
          setDate(undefined);
          env.flush();
          expect(countdown.read()).toEqual([8000, false]);
          countdown.start();
          passes(1000);
          expect(countdown.read()).toEqual([7000, true]);
        }),
    },
    {
      id: "createCountdown.target.invalid",
      says: "an invalid targetDate gives 0, neither runs nor completes, and a valid one after it starts it",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const [date, setDate] = env.createSignal<number | string>("not a date");
          const countdown = counted({ targetDate: date });
          countdown.start();
          passes(3000);
          expect([countdown.read(), countdown.calls]).toEqual([[0, false], []]);
          setDate(newYear + 8000);
          env.flush();
          expect(countdown.read()).toEqual([5000, true]);
          passes(1000);
          setDate("still not a date");
          env.flush();
          expect([countdown.read(), countdown.calls]).toEqual([[0, false], ["4000"]]);
        }),
    },
    {
      id: "createCountdown.count-start.changes",
      says: "a new countStart resets the count while it is idle or paused, and leaves a running countdown alone",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const [from, setFrom] = env.createSignal(30_000);
          const moved = (to: number) => {
            setFrom(to);
            env.flush();
          };
          const countdown = counted({ countStart: from });
          moved(60_000);
          expect(countdown.read()).toEqual([60_000, false]);
          countdown.start();
          passes(1000);
          moved(30_000);
          expect(countdown.read()).toEqual([59_000, true]);
          passes(1000);
          countdown.stop();
          expect(countdown.read()).toEqual([58_000, false]);
          moved(45_000);
          expect(countdown.read()).toEqual([45_000, false]);
        }),
    },
    {
      id: "createCountdown.count-start.not-a-number",
      says: "a countStart of NaN gives 0, and neither runs nor completes",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted }) => {
          const countdown = counted({ countStart: Number.NaN, autoStart: true });
          countdown.start();
          expect([countdown.read(), countdown.calls]).toEqual([[0, false], []]);
        }),
    },
    {
      id: "createCountdown.options.loading",
      says: "with a targetDate that is still loading the page waits, then counts, and the component's body runs once",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const answer = Promise.withResolvers<number>();
        const host = document.createElement("div");
        const page = { bodies: 0 };
        const Sale = () => {
          page.bodies += 1;
          const date = createMemo(() => answer.promise);
          const { count, running } = library.createCountdown({ targetDate: date });
          const left = document.createElement("p");
          insert(left, () => `${count()} ${running()}`);
          return left;
        };
        mount(() =>
          onCleanup(
            render(
              () =>
                createComponent(Loading, {
                  fallback: "loading",
                  get children() {
                    return createComponent(Sale, {});
                  },
                }),
              host,
            ),
          ),
        );
        expect(host.textContent).toBe("loading");
        answer.resolve(Math.ceil(Date.now() / 1000) * 1000 + 3_600_000);
        await answer.promise;
        flush();
        expect(host.textContent).toMatch(/^3\d{6} true$/);
        expect(page.bodies).toBe(1);
      },
    },
    {
      id: "createCountdown.options.loading-command",
      says: "a command called while an option is still loading throws Solid's NotReadyError and changes nothing",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const answer = Promise.withResolvers<number>();
        const calls: string[] = [];
        const countdown = mount(() => {
          const from = createMemo(() => answer.promise);
          return library.createCountdown({
            countStart: from,
            onComplete: () => calls.push("complete"),
          });
        });
        for (const command of [countdown.start, countdown.stop, countdown.reset]) {
          expect(command).toThrow(NotReadyError);
        }
        flush();
        expect(countdown.running()).toBe(false);
        answer.resolve(60_000);
        await answer.promise;
        flush();
        expect([countdown.count(), countdown.running(), calls]).toEqual([60_000, false, []]);
      },
    },
    {
      id: "createCountdown.interval.changes",
      says: "a new interval moves the next tick of a running countdown, and one below 1 is 1",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const [interval, setInterval] = env.createSignal(1000);
          const countdown = counted({ countStart: 5000, interval, autoStart: true });
          passes(1100);
          setInterval(500);
          env.flush();
          passes(400);
          expect(countdown.calls).toEqual(["4000", "3500"]);
          const quickest = counted({ countStart: 3, interval: 0, autoStart: true });
          passes(3);
          expect(quickest.calls).toEqual(["2", "1", "0", "complete"]);
        }),
    },
    {
      id: "createCountdown.formatted.parts",
      says: "formatted splits the count into whole days, hours, minutes, seconds and milliseconds",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, () => {
          const parts = (countStart: number) =>
            env.mount(() => env.library.createCountdown({ countStart })).formatted();
          expect(parts(90_061_500)).toEqual({
            days: 1,
            hours: 1,
            minutes: 1,
            seconds: 1,
            milliseconds: 500,
          });
          expect(parts(86_399_999)).toEqual({
            days: 0,
            hours: 23,
            minutes: 59,
            seconds: 59,
            milliseconds: 999,
          });
        }),
    },
    {
      id: "createCountdown.callbacks.latest",
      says: "onTick and onComplete are read when they are called",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ passes }) => {
          const calls: string[] = [];
          const options = {
            countStart: 2000,
            autoStart: true,
            onTick: () => calls.push("first onTick"),
            onComplete: () => calls.push("first onComplete"),
          };
          env.mount(() => env.library.createCountdown(options));
          passes(1000);
          options.onTick = () => calls.push("second onTick");
          options.onComplete = () => calls.push("second onComplete");
          passes(1000);
          expect(calls).toEqual(["first onTick", "second onTick", "second onComplete"]);
        }),
    },
    {
      id: "createCountdown.callbacks.untracked",
      says: "a callback that reads a signal is not run again by it, and raises no diagnostic when a past targetDate completes the countdown as it is created or changes",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted }) => {
          const [date, setDate] = env.createSignal(newYear - 1000);
          const [name, setName] = env.createSignal("first");
          const names: string[] = [];
          const countdown = counted({ targetDate: date, onComplete: () => names.push(name()) });
          setName("second");
          env.flush();
          expect(names).toEqual(["first"]);
          setDate(newYear + 5000);
          env.flush();
          setDate(newYear - 2000);
          env.flush();
          expect([names, countdown.read()]).toEqual([
            ["first", "second"],
            [0, false],
          ]);
        }),
    },
    {
      id: "createCountdown.dispose.no-timer",
      says: "once its owner is disposed no timer is left, nothing is called and start does nothing",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const countdown = counted({ countStart: 5000, autoStart: true });
          expect(vi.getTimerCount()).toBe(1);
          env.unmount();
          expect(vi.getTimerCount()).toBe(0);
          countdown.start();
          expect(vi.getTimerCount()).toBe(0);
          passes(3000);
          expect(countdown.calls).toEqual([]);
        }),
    },
    {
      id: "createCountdown.dispose.in-the-last-tick",
      says: "an onTick that disposes its owner in the last tick leaves onComplete uncalled",
      status: "holds",
      env: "browser",
      check: (env) =>
        atNewYear(env, ({ counted, passes }) => {
          const countdown = counted({
            countStart: 1000,
            autoStart: true,
            onTick: () => env.unmount(),
          });
          passes(1000);
          expect(countdown.calls).toEqual(["0"]);
        }),
    },
    {
      id: "createCountdown.server.waits",
      says: "on the server it reads no browser resource, does not run, and is at countStart, or at 0 with a targetDate",
      status: "holds",
      env: "server",
      check: (env) => {
        const { touched, seen } = readOnTheServer(env, (see) => {
          const calls: string[] = [];
          const from = env.library.createCountdown({
            countStart: 61_000,
            autoStart: true,
            onTick: () => calls.push("tick"),
          });
          const to = env.library.createCountdown({
            targetDate: 0,
            onComplete: () => calls.push("complete"),
          });
          from.start();
          to.start();
          see(from.count(), from.running(), from.formatted().minutes, to.count(), to.running());
          see(calls);
        });
        expect(touched).toEqual([]);
        expect(seen).toEqual([61_000, false, 1, 0, false, []]);
      },
    },
  ],
};
