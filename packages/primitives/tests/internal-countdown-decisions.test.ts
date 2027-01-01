import { expect, test } from "vite-plus/test";
import {
  begun,
  changedFrom,
  type CountdownSettings,
  idleCountdown,
  started,
  stopped,
  ticked,
} from "#/src/internal-countdown-decisions.ts";

const tenSeconds: CountdownSettings = {
  target: undefined,
  from: 10_000,
  interval: 1000,
  autoStart: true,
};

test("a tick a millisecond early near the end still plans the end, not a moment past it", () => {
  const settings = { ...tenSeconds, from: 2500 };
  const run = begun(idleCountdown(settings), 0, settings);
  const early = ticked(ticked(run, 1000, settings), 2499, settings);

  expect(early).toEqual({ count: 500, completed: false, run: { end: 2500, origin: 0, due: 2500 } });
  expect(ticked(early, 2500, settings)).toEqual({ count: 0, completed: true, run: undefined });
});

test("a clock set back gives the longer time left, and the next tick a whole interval on", () => {
  const settings = { ...tenSeconds, target: 100_000 };
  const run = begun(idleCountdown(settings), 90_000, settings);

  expect(ticked(run, 60_000, settings)).toEqual({
    count: 40_000,
    completed: false,
    run: { end: 100_000, origin: 100_000, due: 61_000 },
  });
});

test("steps that change nothing give the countdown they took", () => {
  const idle = idleCountdown(tenSeconds);
  const run = started(idle, 0, tenSeconds);

  expect(stopped(idle, 5, tenSeconds)).toBe(idle);
  expect(ticked(idle, 5, tenSeconds)).toBe(idle);
  expect(started(run, 5, tenSeconds)).toBe(run);
  expect(changedFrom(tenSeconds)(run, 5, { ...tenSeconds, autoStart: false })).toBe(run);
});

test("before its start, a countdown toward a date shows 0, a countStart beside it or not", () => {
  expect(idleCountdown({ ...tenSeconds, target: 100_000 }).count).toBe(0);
  expect(idleCountdown(tenSeconds).count).toBe(10_000);
});
