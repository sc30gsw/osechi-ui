import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { isTimeDisabled, passedTimeLimit, timeLimitOn } from "#/src/internal-time-limits.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { wholeTimes } from "#/tests/support/times.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

test.each([
  ["10:00", {}, false],
  ["10:00", { disabled: true }, true],
  ["10:00", { minTime: "10:00" }, false],
  ["10:00", { minTime: "10:00:01" }, true],
  ["10:00", { maxTime: "10:00" }, false],
  ["10:00", { maxTime: "09:59:59" }, true],
  ["10:00", { minTime: "", maxTime: "" }, false],
  ["10:00", { minTime: "09:00", maxTime: "11:00", disableTime: ["10:30"] }, false],
  ["10:00", { disableTime: ["09:00", "10:00:30"] }, true],
  ["10:00:00", { disableTime: ["10:00:30"], withSeconds: true }, false],
  ["10:00:30", { disableTime: ["10:00:30"], withSeconds: true }, true],
  ["", { disableTime: [""] }, false],
  ["10:00", { disableTime: (time: string) => time === "10:00" }, true],
  ["10:30", { disableTime: (time: string) => time === "10:00" }, false],
])("the control of %s with %o is disabled: %s", (time, limits, isDisabled) => {
  expect(isTimeDisabled(time, { withSeconds: false, ...limits })).toBe(isDisabled);
});

test.each([
  ["09:59", { minTime: "10:00", maxTime: "18:00" }, "10:00"],
  ["10:00", { minTime: "10:00", maxTime: "18:00" }, undefined],
  ["18:00", { minTime: "10:00", maxTime: "18:00" }, undefined],
  ["18:01", { minTime: "10:00", maxTime: "18:00" }, "18:00"],
  ["", { minTime: "10:00" }, undefined],
  ["09:00", { minTime: "", maxTime: "" }, undefined],
  ["10:00:00", { minTime: "10:00:00", withSeconds: true }, undefined],
  ["18:00:00", { maxTime: "18:00:00", withSeconds: true }, undefined],
  ["18:00:30", { maxTime: "18:00" }, undefined],
  ["18:00:30", { maxTime: "18:00", withSeconds: true }, undefined],
  ["18:01:00", { maxTime: "18:00", withSeconds: true }, "18:00"],
  ["10:00", { minTime: "10:00:30", withSeconds: true }, undefined],
  ["09:59", { minTime: "10:00:30", withSeconds: true }, "10:00:30"],
  ["18:00:00.5", { maxTime: "18:00:00", withSeconds: true }, "18:00:00"],
  ["10:00:00.2", { minTime: "10:00:00.5", withSeconds: true }, "10:00:00.5"],
  ["18:00:00.5", { maxTime: "18:00:00" }, undefined],
  ["15:00", { minTime: "20:00", maxTime: "10:00" }, "20:00"],
  ["09:00", { minTime: "noon" }, undefined],
])("the limit that %s passes with %o is %s", (time, limits, limit) => {
  expect(passedTimeLimit(time, limits)).toBe(limit);
});

test("the limit a time passes is the nearest end of the range it lies outside, to the second only with seconds", async (context) => {
  await assertProperty(
    context,
    fc.property(
      wholeTimes(23),
      wholeTimes(23),
      wholeTimes(23),
      fc.boolean(),
      (time, one, other, withSeconds) => {
        const [min, max] = one.total < other.total ? [one, other] : [other, one];
        const unit = withSeconds ? 1 : 60;
        const at = ({ total }: { total: number }) => Math.floor(total / unit);
        const nearest = at(time) < at(min) ? min.text : at(time) > at(max) ? max.text : undefined;
        expect(
          passedTimeLimit(time.text, { minTime: min.text, maxTime: max.text, withSeconds }),
        ).toBe(nearest);
      },
    ),
  );
});

onEveryTemporal(() => {
  test.each([
    ["2022-04-11 00:30:00", "2022-04-11 00:30:00", "00:30:00"],
    ["2022-04-11 00:00:00", "2022-04-11 00:30:00", "00:30:00"],
    ["2022-04-11 18:00:00", "2022-04-11 00:30:00", "00:30:00"],
    ["2022-04-11", "2022-04-11", "00:00:00"],
    ["2022-04-11 12:00:00", new Date(2022, 3, 11, 10, 30), "10:30:00"],
    ["2022-04-12 00:00:00", "2022-04-11 00:30:00", undefined],
    ["2022-04-10 23:59:59", "2022-04-11 00:30:00", undefined],
    ["2022-04-11 00:00:00", undefined, undefined],
    [null, "2022-04-11 00:30:00", undefined],
    ["not a date", "not a date", undefined],
  ])("the time limit on %s from %s is %s", (value, limit, time) => {
    expect(timeLimitOn(value, limit)).toBe(time);
  });

  test("a Temporal limit is read as a string is", () => {
    const limit = Temporal.PlainDateTime.from("2022-04-11T22:30");
    expect(timeLimitOn("2022-04-11 08:00:00", limit)).toBe("22:30:00");
  });
});
