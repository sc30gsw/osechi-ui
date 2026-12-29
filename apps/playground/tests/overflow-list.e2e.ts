import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "OverflowList";
const test = base.extend(showsOnly("../src/sections/OverflowListSection.tsx"));

const teas = ["Sencha", "Matcha", "Hojicha", "Genmaicha", "Gyokuro", "Bancha", "Kukicha"];

describe("teas that do not fit in one row", () => {
  test("shows those that fit, and the rest behind a button", async ({ browser, hydrated }) => {
    await focusOn(browser, "overflow-list", component, ["[data-osechi-shared-portal-node]"]);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "overflow-list");
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const more = section.getByRole("button", { name: /^\+\d$/ });
    const hidden = async () => Number((await more.textContent())?.slice(1));
    const shown = async () => {
      const text = await section.textContent();
      return teas.filter((tea) => text?.includes(tea));
    };

    await caption(browser, component, "Before: the teas that fit, and the number of the others.");
    await expect.poll(async () => (await shown()).length + (await hidden())).toBe(teas.length);
    const before = await hidden();

    await press("Narrow");
    await caption(browser, component, "Narrow: after (on). Fewer teas fit.");
    await expect.poll(hidden).toBeGreaterThan(before);

    await more.click();
    await caption(browser, component, "The button: after (open). It shows the other teas.");
    await expect
      .poll(() =>
        inSection(page, "overflow-list-more").getByText("Kukicha", { exact: true }).isVisible(),
      )
      .toBe(true);
    await more.click();

    await press("Two rows");
    await caption(browser, component, "Two rows: after (on). More teas fit.");
    await expect.poll(hidden).toBeLessThanOrEqual(before);

    await press("From the start");
    await caption(browser, component, "From the start: after (on). The last teas stay.");
    await expect.poll(shown).toContain("Kukicha");
    expect(await shown()).not.toContain("Sencha");

    await press("Three at most");
    await caption(browser, component, "Three at most: after (on). Three teas, though more fit.");
    await expect.poll(async () => (await shown()).length).toBe(3);
  });
});
