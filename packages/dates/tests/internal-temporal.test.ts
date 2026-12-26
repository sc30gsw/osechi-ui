import { afterEach, expect, test, vi } from "vite-plus/test";
import { getFormattedDate } from "#/src/get-formatted-date.ts";
import { toDateString } from "#/src/to-date-string.ts";
import { toDateTimeString } from "#/src/to-date-time-string.ts";
import { platformTemporal } from "#/src/internal-temporal.ts";
import { onEveryTemporal, temporals } from "#/tests/support/temporals.ts";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("the tests run on three different Temporals", () => {
  expect(new Set(temporals.map(([, implementation]) => implementation)).size).toBe(3);
});

onEveryTemporal(() => {
  test("the library takes Temporal from the global when it is called", () => {
    vi.stubGlobal("Temporal", temporals[1][1]);

    expect(platformTemporal()).toBe(temporals[1][1]);
  });
});

test.each([
  ["toDateString", () => toDateString("2021-09-13")],
  ["toDateTimeString", () => toDateTimeString(new Date())],
  [
    "getFormattedDate",
    () =>
      getFormattedDate({
        type: "default",
        date: "2021-09-13",
        locale: "en",
        format: "YYYY",
        labelSeparator: "–",
      }),
  ],
])("%s names both polyfills when the page has no Temporal", (_, call) => {
  vi.stubGlobal("Temporal", undefined);

  expect(call).toThrow(/temporal-polyfill 0\.3\.0 or later, or @js-temporal\/polyfill 0\.5\.0/);
});
