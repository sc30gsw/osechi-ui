import { expect, test } from "vite-plus/test";
import {
  idleTiming,
  type Timing,
  timingAfter,
  type TimingEvent,
  timingMoved,
} from "#/src/internal-timing.ts";

function through(events: readonly TimingEvent[], from: Timing = idleTiming()): Timing {
  return events.reduce(
    (timing, event) => ({ ...timing, ...timingAfter(timing, event).changes }),
    from,
  );
}

test("a settle is current only for the newest run of its scope, and a stale settle changes nothing", () => {
  const started = through([{ kind: "start" }, { kind: "start" }, { kind: "start", path: "a" }]);

  expect([started.form, started.fields.get("a")]).toStrictEqual([2, 3]);
  expect(timingAfter(started, { kind: "settle", ticket: 1 })).toStrictEqual({
    changes: {},
    current: false,
  });
  expect(timingAfter(started, { kind: "settle", path: "a", ticket: 2 }).current).toBe(false);
  expect(through([{ kind: "settle", ticket: 2 }], started).form).toBe(0);
  expect(through([{ kind: "settle", path: "a", ticket: 3 }], started).fields.size).toBe(0);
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
    changes: { waiting: new Set() },
    current: true,
  });
  expect(through([{ kind: "start", path: "a" }], waiting).waiting.size).toBe(0);
  expect(timingAfter(idleTiming(), { kind: "fire", path: "a" }).current).toBe(false);
});

test("a start and a fire of one path leave the debounce of another", () => {
  const waiting = through([
    { kind: "wait", path: "a" },
    { kind: "wait", path: "b" },
  ]);

  expect(through([{ kind: "start", path: "a" }], waiting).waiting).toStrictEqual(new Set(["b"]));
  expect(through([{ kind: "fire", path: "a" }], waiting).waiting).toStrictEqual(new Set(["b"]));
});

test("submitting stays true until the last submit settles, and a value set by hand stays until then", () => {
  const two = through([{ kind: "submit" }, { kind: "submit" }]);
  const byHand = through([{ kind: "set-submitting", submitting: false }], two);

  expect(through([{ kind: "submitted" }], two).submitting).toBe(true);
  expect(through([{ kind: "submitted" }, { kind: "submitted" }], two).submitting).toBe(false);
  expect(through([{ kind: "submitted" }], byHand).submitting).toBe(false);
  expect(through([{ kind: "submitted" }], idleTiming()).submits).toBe(0);
});

test("a list change moves each run and each debounce to its place, and drops one that has none", () => {
  const timing = through([
    { kind: "start", path: "a" },
    { kind: "start", path: "b" },
    { kind: "wait", path: "c" },
    { kind: "wait", path: "d" },
  ]);

  expect(timingMoved(timing, new Map([["a", "b"]]), new Map([["d", "c"]]))).toStrictEqual({
    fields: new Map([["b", 1]]),
    waiting: new Set(["c"]),
  });
});

test("a list change gives no run to the place of a path that has none", () => {
  const timing = through([{ kind: "start", path: "a" }]);

  expect(timingMoved(timing, new Map([["b", "c"]]), new Map())).toStrictEqual({
    fields: new Map(),
    waiting: new Set(),
  });
});
