import { expect, test } from "vite-plus/test";
import { isTimeDisabled, timeLimitOn } from "#/src/internal-time-limits.ts";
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
