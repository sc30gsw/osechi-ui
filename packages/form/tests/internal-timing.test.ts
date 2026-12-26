import { expect, test } from "vite-plus/test";
import { idleTiming, type Timing, timingAfter, type TimingEvent } from "#/src/internal-timing.ts";

function through(events: readonly TimingEvent[], from: Timing = idleTiming()): Timing {
  return events.reduce((timing, event) => timingAfter(timing, event).timing, from);
}

test("a settle is current only for the newest run of its scope, and a stale settle changes nothing", () => {
  const started = through([{ kind: "start" }, { kind: "start" }, { kind: "start", path: "a" }]);

  expect([started.form, started.fields.get("a")]).toStrictEqual([2, 3]);
  expect(timingAfter(started, { kind: "settle", ticket: 1 })).toStrictEqual({
    timing: started,
    current: false,
  });
  expect(timingAfter(started, { kind: "settle", path: "a", ticket: 2 }).current).toBe(false);
  expect(timingAfter(started, { kind: "settle", ticket: 2 }).timing.form).toBe(0);
  expect(timingAfter(started, { kind: "settle", path: "a", ticket: 3 }).timing.fields.size).toBe(0);
});

test("reset makes every run stale and drops every debounce and every submit in flight, but not a submitting set by hand", () => {
  const reset = through([
    { kind: "submit" },
    { kind: "start" },
    { kind: "wait", path: "b" },
    { kind: "reset" },
  ]);

  expect(reset).toStrictEqual({
    ...idleTiming(),
    issued: 1,
  });
  expect(timingAfter(reset, { kind: "settle", ticket: 1 }).current).toBe(false);
  expect(timingAfter(reset, { kind: "fire", path: "b" }).current).toBe(false);
  expect(
    through([{ kind: "set-submitting", submitting: true }, { kind: "reset" }]).submitting,
  ).toBe(true);
});

test("a start of a path drops its debounce, and a fire is current only while the path waits", () => {
  const waiting = through([{ kind: "wait", path: "a" }]);

  expect(timingAfter(waiting, { kind: "fire", path: "a" })).toStrictEqual({
    timing: idleTiming(),
    current: true,
  });
  expect(timingAfter(waiting, { kind: "start", path: "a" }).timing.waiting.size).toBe(0);
  expect(timingAfter(idleTiming(), { kind: "fire", path: "a" }).current).toBe(false);
});

test("submitting stays true until the last submit settles, and a value set by hand stays until then", () => {
  const two = through([{ kind: "submit" }, { kind: "submit" }]);
  const byHand = timingAfter(two, { kind: "set-submitting", submitting: false }).timing;

  expect(through([{ kind: "submitted" }], two).submitting).toBe(true);
  expect(through([{ kind: "submitted" }, { kind: "submitted" }], two).submitting).toBe(false);
  expect(through([{ kind: "submitted" }], byHand).submitting).toBe(false);
  expect(through([{ kind: "submitted" }], idleTiming()).submits).toBe(0);
});
