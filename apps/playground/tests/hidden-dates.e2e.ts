import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { hiddenDatesNames, hiddenDatesSectionId } from "#/src/sections/hidden-dates-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/HiddenDatesSection.tsx"));

const component = "HiddenDatesInput";

describe("the hidden dates of the playground", () => {
  test("a form sends one date, several dates and a range as text, with their times when asked", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, hiddenDatesSectionId, component);
    const section = inSection(playwrightPage(hydrated), hiddenDatesSectionId);
    const send = () => section.getByRole("button", { name: hiddenDatesNames.send }).click();
    const sent = () => section.locator("dd").allTextContents();

    await caption(browser, component, "Before: nothing is sent.");
    expect(await sent()).toEqual([]);

    await send();
    await expect
      .poll(sent)
      .toEqual(["2026-03-10", "2026-03-10, 2026-03-20", "2026-03-10 – 2026-03-20", "2026-03-10 –"]);
    await caption(browser, component, "After: the form sent each value as text.");

    await caption(browser, component, "withTime: before (off). The days have no time.");
    await section.getByLabel(hiddenDatesNames.withTime).check();
    await send();
    await expect
      .poll(sent)
      .toEqual([
        "2026-03-10 09:30:00",
        "2026-03-10 09:30:00, 2026-03-20 00:00:00",
        "2026-03-10 09:30:00 – 2026-03-20 00:00:00",
        "2026-03-10 09:30:00 –",
      ]);
    await caption(browser, component, "withTime: after (on). Each day has its time.");
  });
});
