import { expect } from "e2e";
import type config from "../../../../e2e.dev.config.ts";
import { openHydrated, test as baseTest } from "#/tests/support/e2e-playground.ts";

const test = baseTest.extend<{}, {}, typeof config>({});

function solidTimelineEntries(): number {
  return performance
    .getEntriesByType("measure")
    .filter(
      (entry) =>
        Reflect.get(Object(Reflect.get(entry, "detail")), "devtools")?.trackGroup === "Solid",
    ).length;
}

test("the development page paints no Solid timeline entries, because a browser can refuse one and warn", async ({
  app,
  browser,
}) => {
  await openHydrated(app, browser);
  expect(await browser.evaluate(solidTimelineEntries)).toBe(0);
});
