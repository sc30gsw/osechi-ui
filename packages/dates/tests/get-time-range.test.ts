import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { getTimeRange } from "#/src/functions.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { wholeTimes } from "#/tests/support/times.ts";

test.each([
  ["00:00:00", "02:00:00", "01:00:00", ["00:00:00", "01:00:00", "02:00:00"]],
  ["00:00:00", "00:10:00", "00:05:00", ["00:00:00", "00:05:00", "00:10:00"]],
  ["00:00:00", "00:00:10", "00:00:05", ["00:00:00", "00:00:05", "00:00:10"]],
  ["00:00:00", "01:00:00", "00:30:00", ["00:00:00", "00:30:00", "01:00:00"]],
  ["10:00", "11:15", "00:30", ["10:00:00", "10:30:00", "11:00:00"]],
  ["23:00", "25:00", "01:00", ["23:00:00", "24:00:00", "25:00:00"]],
  ["11:00", "10:00", "00:30", []],
  ["noon", "14:00", "01:00", []],
])("from %s to %s by %s", (startTime, endTime, interval, times) => {
  expect(getTimeRange({ startTime, endTime, interval })).toEqual(times);
});

test.each(["00:00:00", "", "-1:00"])(
  "an interval of %o, which goes nowhere, gives no time",
  (interval) => {
    expect(getTimeRange({ startTime: "10:00", endTime: "11:00", interval })).toEqual([]);
  },
);

test.each(["noon", "00:00:1e-12"])(
  "an interval of %o, which is no time or too short to move the start, gives the start alone",
  (interval) => {
    expect(getTimeRange({ startTime: "10:00", endTime: "11:00", interval })).toEqual(["10:00:00"]);
  },
);

test("a range holds every step from its start, and none past its end", async (context) => {
  await assertProperty(
    context,
    fc.property(wholeTimes(), wholeTimes(), fc.integer({ min: 1, max: 90 }), (from, to, step) => {
      const range = getTimeRange({
        startTime: from.text,
        endTime: to.text,
        interval: `00:${step}:00`,
      });

      expect(range).toHaveLength(Math.max(0, Math.floor((to.total - from.total) / 60 / step) + 1));
      expect(range[0]).toBe(from.total <= to.total ? from.text : undefined);
      expect(range.toSorted()).toEqual(range);
    }),
  );
});
