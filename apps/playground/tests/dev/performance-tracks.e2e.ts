import { expect } from "e2e";
import type config from "../../../../e2e.dev.config.ts";
import { test as baseTest } from "#/tests/support/e2e-playground.ts";

const test = baseTest.extend<{}, {}, typeof config>({});

function loadedTheTracks(): boolean {
  return performance
    .getEntriesByType("resource")
    .some((entry) => entry.name.includes("solid-performance-tracks"));
}

function solidTimelineEntries(): number {
  return performance
    .getEntriesByType("measure")
    .filter(
      (entry) =>
        Reflect.get(Object(Reflect.get(entry, "detail")), "devtools")?.trackGroup === "Solid",
    ).length;
}

test("the development page loads no Solid performance tracks and paints no timeline entry", async ({
  hydrated,
}) => {
  expect(await hydrated.evaluate(loadedTheTracks)).toBe(false);
  expect(await hydrated.evaluate(solidTimelineEntries)).toBe(0);
});
