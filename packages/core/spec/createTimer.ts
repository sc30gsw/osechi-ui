import { createSignal, flush } from "solid-js";
import { expect } from "vite-plus/test";
import { fixture } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference, Rendered } from "#/spec/format.ts";
import { newYear, onAHeldClock } from "#/spec/timer-clock.ts";
import type * as Library from "#/src/index.ts";

const reference = {
  props: [],
  parts: [],
  variables: [],
  exports: [
    "createTimer",
    "createTimer.parse",
    "getTimerValue",
    "formatTimerValue",
    "parseDuration",
  ],
} as const satisfies Reference;

const target = fixture("Box", {}, "Target");

const libraryOf = ({ exports }: Rendered) => exports as unknown as typeof Library;

function timing(rendered: Rendered, options: Library.TimerOptions = {}) {
  const calls: string[] = [];
  const timer = rendered.inside(() =>
    libraryOf(rendered).createTimer({
      onTick: ({ totalMs }) => void calls.push(`tick ${totalMs}`),
      onComplete: () => void calls.push("complete"),
      ...options,
    }),
  );
  flush();
  return {
    ...timer,
    calls: () => calls.splice(0),
    shown: () => {
      flush();
      return timer.value().totalMs;
    },
    state: () => {
      flush();
      return [timer.value().totalMs, timer.running(), timer.paused()];
    },
  };
}

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;

export const createTimerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "createTimer.start.waits",
      says: "with no options it is a stopwatch that waits at 0, neither running nor paused, and calls nothing",
      about: "export createTimer",
      fixture: target,
      assert: (rendered) =>
        onAHeldClock(flush, (after) => {
          const timer = timing(rendered);
          expect(timer.state(), "at first").toEqual([0, false, false]);
          after(5000);
          expect(timer.state(), "later").toEqual([0, false, false]);
          expect(timer.calls(), "calls").toEqual([]);
        }),
      status: "holds",
    },
    {
      id: "createTimer.start.by-itself",
      says: "autoStart starts it, up from startMs or down from it with countdown",
      about: "export createTimer",
      fixture: target,
      assert: (rendered) =>
        onAHeldClock(flush, (after) => {
          const up = timing(rendered, { startMs: 5000, autoStart: true });
          const down = timing(rendered, { startMs: 5000, autoStart: true, countdown: true });
          after(2000);
          expect(up.state(), "up").toEqual([7000, true, false]);
          expect(down.state(), "down").toEqual([3000, true, false]);
        }),
      status: "holds",
    },
    {
      id: "createTimer.pause.keeps-the-time",
      says: "pause keeps the time between two ticks, resume goes on from it, and the ticks keep their places",
      about: "export createTimer",
      fixture: target,
      assert: (rendered) =>
        onAHeldClock(flush, (after) => {
          const timer = timing(rendered, { startMs: 3000, countdown: true });
          timer.start();
          after(1500);
          timer.pause();
          after(5000);
          expect(timer.state(), "paused").toEqual([2000, false, true]);
          timer.resume();
          after(499);
          expect(timer.shown(), "just before the tick").toBe(2000);
          after(1);
          expect(timer.state(), "at the tick").toEqual([1000, true, false]);
          after(1000);
          expect(timer.calls(), "calls").toEqual(["tick 2000", "tick 1000", "tick 0", "complete"]);
        }),
      status: "holds",
    },
    {
      id: "createTimer.complete.once-for-each-run",
      says: "it stops at targetMs, which a tick reaches between two intervals too, calls onComplete once, and start then runs again from startMs",
      about: "export createTimer",
      fixture: target,
      assert: (rendered) =>
        onAHeldClock(flush, (after) => {
          const timer = timing(rendered, { targetMs: 1500 });
          timer.start();
          after(1499);
          expect(timer.state(), "just before").toEqual([1000, true, false]);
          after(5000);
          expect(timer.state(), "at the target").toEqual([1500, false, false]);
          expect(timer.calls(), "the first run").toEqual(["tick 1000", "tick 1500", "complete"]);
          timer.start();
          expect(timer.state(), "started again").toEqual([0, true, false]);
          after(1500);
          expect(timer.calls(), "the second run").toEqual(["tick 1000", "tick 1500", "complete"]);
        }),
      status: "holds",
    },
    {
      id: "createTimer.complete.at-once",
      says: "a start with nothing to count completes at once, and not again until a reset",
      about: "export createTimer",
      fixture: target,
      assert: (rendered) =>
        onAHeldClock(flush, () => {
          const timer = timing(rendered, { countdown: true });
          timer.start();
          expect(timer.state(), "after the start").toEqual([0, false, false]);
          timer.start();
          expect(timer.calls(), "after two starts").toEqual(["complete"]);
          timer.reset();
          timer.start();
          expect(timer.calls(), "after a reset").toEqual(["complete"]);
        }),
      status: "holds",
    },
    {
      id: "createTimer.reset.and-restart",
      says: "reset stops it at startMs, and restart runs it from there, with a whole interval to the next tick",
      about: "export createTimer",
      fixture: target,
      assert: (rendered) =>
        onAHeldClock(flush, (after) => {
          const timer = timing(rendered, { startMs: 9000, countdown: true, autoStart: true });
          after(2500);
          timer.restart();
          expect(timer.state(), "restarted").toEqual([9000, true, false]);
          after(999);
          expect(timer.shown(), "just before the tick").toBe(9000);
          after(1);
          expect(timer.shown(), "at the tick").toBe(8000);
          timer.reset();
          after(5000);
          expect(timer.state(), "reset").toEqual([9000, false, false]);
        }),
      status: "holds",
    },
    {
      id: "createTimer.options.live",
      says: "a change of startMs or countdown puts a running timer back and stops it, and one of targetMs or interval plans its next tick again",
      about: "export createTimer",
      fixture: target,
      assert: (rendered) =>
        onAHeldClock(flush, (after) => {
          const [startMs, setStartMs] = createSignal(0);
          const [countdown, setCountdown] = createSignal(false);
          const [targetMs, setTargetMs] = createSignal<number | undefined>(undefined);
          const [interval, setInterval] = createSignal(5000);
          const timer = timing(rendered, {
            startMs,
            countdown,
            targetMs,
            interval,
            autoStart: true,
          });
          after(1000);
          setInterval(2000);
          after(1000);
          expect(timer.shown(), "a shorter interval").toBe(2000);
          setTargetMs(2500);
          after(500);
          expect(timer.state(), "a target that is near").toEqual([2500, false, false]);
          timer.restart();
          setStartMs(9000);
          expect(timer.state(), "another startMs").toEqual([9000, false, false]);
          setTargetMs(undefined);
          timer.start();
          setCountdown(true);
          expect(timer.state(), "another direction").toEqual([9000, false, false]);
        }),
      status: "holds",
    },
    {
      id: "createTimer.options.the-same",
      says: "an option that is written again with the same whole number leaves a running timer alone, a tick that is due included",
      about: "export createTimer",
      fixture: target,
      assert: (rendered) =>
        onAHeldClock(flush, (after) => {
          const [startMs, setStartMs] = createSignal(3000);
          const timer = timing(rendered, { startMs, autoStart: true });
          after(999);
          const clock = { now: Date.now };
          Date.now = () => clock.now() + 1;
          setStartMs(3000.4);
          flush();
          after(1);
          Date.now = clock.now;
          expect(timer.calls(), "the tick that was due").toEqual(["tick 4001"]);
          expect(timer.state()).toEqual([4001, true, false]);
        }),
      status: "holds",
    },
    {
      id: "createTimer.options.not-a-number",
      says: "a startMs that is negative or not finite is 0, a targetMs that is not a number is left out, an interval of 0 is 1, one that is not a number is 1000 and one no timer can hold is cut to the longest",
      about: "export createTimer",
      fixture: target,
      assert: (rendered) =>
        onAHeldClock(flush, (after) => {
          for (const startMs of [-5, Number.NaN, Number.POSITIVE_INFINITY]) {
            expect(timing(rendered, { startMs }).shown(), `startMs ${startMs}`).toBe(0);
          }
          const open = timing(rendered, { targetMs: Number.NaN, autoStart: true });
          const fast = timing(rendered, { interval: 0, targetMs: 3, autoStart: true });
          const plain = timing(rendered, { interval: Number.NaN, autoStart: true });
          const slow = timing(rendered, { interval: 1e12, autoStart: true });
          after(1000);
          expect(open.state(), "targetMs NaN").toEqual([1000, true, false]);
          expect(fast.calls(), "interval 0").toEqual(["tick 1", "tick 2", "tick 3", "complete"]);
          expect(plain.calls(), "interval NaN").toEqual(["tick 1000"]);
          expect(slow.calls(), "interval 1e12").toEqual([]);
        }),
      status: "holds",
    },
    {
      id: "createTimer.clock.late-and-back",
      says: "a tick that comes late shows the time of the clock, and a clock set back takes nothing off the time counted, which goes on from there",
      about: "export createTimer",
      fixture: target,
      assert: (rendered) =>
        onAHeldClock(flush, (after) => {
          const timer = timing(rendered, { startMs: 90_000, countdown: true, autoStart: true });
          const clock = { now: Date.now };
          Date.now = () => clock.now() + 30_500;
          after(1000);
          expect(timer.shown(), "31.5 s on").toBe(59_000);
          Date.now = () => clock.now() - 10_000;
          after(1000);
          expect(timer.shown(), "set back").toBe(58_000);
          Date.now = clock.now;
        }),
      status: "holds",
    },
    {
      id: "createTimer.clock.early",
      says: "a timeout that the browser runs up to 4 ms before its time is the tick it was set for, and not one more, and one that runs far too soon shows the time of the clock",
      about: "export createTimer",
      fixture: target,
      assert: (rendered) =>
        onAHeldClock(flush, (after) => {
          const down = timing(rendered, { startMs: 3000, countdown: true, autoStart: true });
          const up = timing(rendered, { autoStart: true });
          const now = Date.now;
          Date.now = () => now() - 4;
          after(1000);
          expect(down.calls(), "a countdown's first tick").toEqual(["tick 2000"]);
          expect(up.calls(), "a stopwatch's first tick").toEqual(["tick 1000"]);
          after(1004);
          expect(down.calls(), "a countdown's second tick").toEqual(["tick 1000"]);
          expect(up.calls(), "a stopwatch's second tick").toEqual(["tick 2000"]);
          Date.now = now;
          const soon = timing(rendered, { autoStart: true });
          Date.now = () => now() - 100;
          after(1000);
          expect(soon.calls(), "far too soon").toEqual(["tick 900"]);
          Date.now = now;
        }),
      status: "holds",
    },
    {
      id: "createTimer.complete.between-ticks",
      says: "a countdown that ends between two ticks shows its end",
      about: "export createTimer",
      fixture: target,
      assert: (rendered) =>
        onAHeldClock(flush, (after) => {
          const timer = timing(rendered, { startMs: 2500, countdown: true, autoStart: true });
          after(2500);
          expect(timer.calls()).toEqual(["tick 1500", "tick 500", "tick 0", "complete"]);
          expect(timer.progress(), "progress").toBe(1);
        }),
      status: "holds",
    },
    {
      id: "createTimer.clock.fraction",
      says: "times with a fraction are rounded, so it ticks once for each interval",
      about: "export createTimer",
      fixture: target,
      assert: (rendered) =>
        onAHeldClock(flush, (after) => {
          const timer = timing(rendered, { interval: 1000 / 60, autoStart: true });
          after(1000);
          expect(timer.calls(), "an interval").toHaveLength(58);
          const down = timing(rendered, { startMs: 4999.7, countdown: true, autoStart: true });
          after(5000);
          expect(down.calls(), "a start").toEqual([
            "tick 4000",
            "tick 3000",
            "tick 2000",
            "tick 1000",
            "tick 0",
            "complete",
          ]);
          const up = timing(rendered, { targetMs: 1499.6, autoStart: true });
          after(1500);
          expect(up.calls(), "a target").toEqual(["tick 1000", "tick 1500", "complete"]);
        }),
      status: "holds",
    },
    {
      id: "createTimer.progress.share",
      says: "progress is the share of the way from startMs to targetMs, 0 for a stopwatch with no targetMs and 1 where there is no way to go",
      about: "export createTimer",
      fixture: target,
      assert: (rendered) =>
        onAHeldClock(flush, (after) => {
          const progressOf = (options: Library.TimerOptions) => {
            const timer = timing(rendered, { ...options, autoStart: true });
            after(1000);
            return timer.progress();
          };
          expect(progressOf({ countdown: true, startMs: 4000 }), "down").toBe(0.25);
          expect(progressOf({ countdown: true, startMs: 5000, targetMs: 3000 }), "part").toBe(0.5);
          expect(progressOf({ startMs: 1000, targetMs: 5000 }), "up").toBe(0.25);
          expect(progressOf({}), "with no target").toBe(0);
          expect(progressOf({ startMs: 3000, targetMs: 3000 }), "already there").toBe(1);
          expect(progressOf({ targetMs: 500 }), "past the target").toBe(1);
        }),
      status: "holds",
    },
    {
      id: "createTimer.callbacks.can-drive-it",
      says: "onTick can pause it and onComplete can start it again, and each is read when it is called",
      about: "export createTimer",
      fixture: target,
      assert: (rendered) =>
        onAHeldClock(flush, (after) => {
          const heard: string[] = [];
          const held: { timer?: Library.TimerController } = {};
          const options: Library.TimerOptions = {
            startMs: 2000,
            countdown: true,
            autoStart: true,
            onTick: () => held.timer?.pause(),
            onComplete: () => {
              heard.push("complete");
              held.timer?.start();
            },
          };
          const timer = rendered.inside(() => libraryOf(rendered).createTimer(options));
          held.timer = timer;
          after(1000);
          expect(timer.paused(), "paused by onTick").toBe(true);
          options.onTick = undefined;
          timer.start();
          after(1000);
          expect(heard, "completed").toEqual(["complete"]);
          expect([timer.value().totalMs, timer.running()], "started again").toEqual([2000, true]);
        }),
      status: "holds",
    },
    {
      id: "createTimer.disposed.stays-still",
      says: "once its owner is gone it ticks no more, and a command does nothing",
      about: "export createTimer",
      fixture: target,
      assert: async (rendered) => {
        const timer = rendered.inside(() =>
          libraryOf(rendered).createTimer({ onTick: () => void ticks.push("tick") }),
        );
        const ticks: string[] = [];
        await onAHeldClock(flush, (after) => {
          timer.start();
          after(1000);
          expect(ticks, "while it is there").toEqual(["tick"]);
          rendered.leave();
          after(3000);
          timer.restart();
          after(3000);
          expect(ticks, "once it is gone").toEqual(["tick"]);
        });
      },
      status: "holds",
    },
    {
      id: "createTimer.value.units",
      says: "getTimerValue splits milliseconds into days, hours, minutes, seconds and milliseconds, and gives 0 for less than 0",
      about: "export getTimerValue",
      fixture: target,
      assert: (rendered) => {
        const { getTimerValue } = libraryOf(rendered);
        const total = 2 * day + 3 * hour + 4 * minute + 5006;
        expect(getTimerValue(total)).toEqual({
          totalMs: total,
          days: 2,
          hours: 3,
          minutes: 4,
          seconds: 5,
          milliseconds: 6,
        });
        expect(getTimerValue(-1).totalMs, "less than 0").toBe(0);
      },
      status: "holds",
    },
    {
      id: "createTimer.value.format",
      says: "formatTimerValue writes each token, the two- and three-letter ones with zeros in front, and replaces a letter inside a word too",
      about: "export formatTimerValue",
      fixture: target,
      assert: (rendered) => {
        const { formatTimerValue } = libraryOf(rendered);
        const total = 2 * day + 3 * hour + 4 * minute + 5046;
        expect(formatTimerValue(total, "DD:HH:mm:ss:SSS"), "with zeros").toBe("02:03:04:05:046");
        expect(formatTimerValue(total, "D-H-m-s-S"), "without").toBe("2-3-4-5-46");
        expect(formatTimerValue(total, "ss.SS"), "hundredths").toBe("05.04");
        expect(formatTimerValue(total, "Hours"), "inside a word").toBe("3our5");
      },
      status: "holds",
    },
    {
      id: "createTimer.parse.same",
      says: "createTimer.parse is parseDuration",
      about: "export createTimer.parse",
      fixture: target,
      assert: (rendered) => {
        const { createTimer, parseDuration } = libraryOf(rendered);
        expect(createTimer.parse).toBe(parseDuration);
      },
      status: "holds",
    },
    {
      id: "createTimer.parse.durations",
      says: "parseDuration adds the units of an object, keeps a number, and gives the time until a date or its text, negative for a past one and 0 for one that is not valid",
      about: "export parseDuration",
      fixture: target,
      assert: (rendered) =>
        onAHeldClock(flush, () => {
          const { parseDuration } = libraryOf(rendered);
          expect(parseDuration({ hours: 1, minutes: 30 }), "an object").toBe(90 * minute);
          expect(parseDuration({ days: 1, seconds: 2, milliseconds: 3 }), "its other units").toBe(
            day + 2003,
          );
          expect(parseDuration(90_000), "a number").toBe(90_000);
          expect(parseDuration(new Date(newYear + 5000)), "a date").toBe(5000);
          expect(parseDuration("2025-12-31T23:59:59Z"), "a past date as text").toBe(-1000);
          expect(parseDuration("no date"), "text that is no date").toBe(0);
          expect(parseDuration(new Date(Number.NaN)), "a date that is not valid").toBe(0);
        }),
      status: "holds",
    },
  ],
};
