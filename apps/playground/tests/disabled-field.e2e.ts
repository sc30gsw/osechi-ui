import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  disabledFieldNames,
  disabledFieldSectionId,
  openings,
} from "#/src/sections/disabled-field-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/DisabledFieldSection.tsx"));
const component = "A disabled field";

describe("a disabled field in a row that opens on a press", () => {
  test("takes the press on it, and the row opens only from its own cells", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, disabledFieldSectionId, component);
    const section = inSection(playwrightPage(hydrated), disabledFieldSectionId);
    const status = () => section.getByRole("status").textContent();

    await caption(browser, component, "Before. No press yet.");
    for (const name of [disabledFieldNames.seat, disabledFieldNames.meal]) {
      const field = section.getByLabel(name);
      await field.click({ force: true });
      expect(await field.evaluate((element) => element.matches(":hover"))).toBe(true);
      expect(await status()).toBe(openings(0));
    }
    await caption(
      browser,
      component,
      "After a press on both disabled fields. The row did not open.",
    );

    await section.getByRole("rowheader").click();
    await expect.poll(status).toBe(openings(1));
    await caption(browser, component, "The row's own cell was pressed. The row opened.");
  });
});
