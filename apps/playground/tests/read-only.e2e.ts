import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import { readOnlyNames, readOnlySectionId } from "#/src/sections/read-only-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ReadOnlySection.tsx"));

const component = "Read-only controls";

describe("the read-only controls of the playground", () => {
  test("a press before the page hydrates, or after it, leaves a read-only switch, checkbox and radio as they started", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const section = inSection(page, readOnlySectionId);
    const controls = [
      section.getByRole("switch", { name: readOnlyNames.switch, exact: true }),
      section.getByRole("checkbox", { name: readOnlyNames.checkbox, exact: true }),
      section.getByRole("radio", { name: readOnlyNames.chosenRadio, exact: true }),
      section.getByRole("radio", { name: readOnlyNames.otherRadio, exact: true }),
    ];
    const pressEach = async () => {
      for (const control of controls) await control.click();
    };
    const states = () => Promise.all(controls.map((control) => control.isChecked()));
    const isHydrated = () =>
      page.evaluate((mark) => document.documentElement.hasAttribute(mark), hydratedMark);
    const atTheStart = [true, true, true, false];

    await focusOn(browser, readOnlySectionId, component);
    await caption(browser, component, "Early press: before. All but the last control are on.");
    const scripts = Promise.withResolvers<void>();
    await page.route(/\.js(?:\?|$)/, async (route) => {
      await scripts.promise;
      await route.continue();
    });
    await page.reload({ waitUntil: "commit" });
    await pressEach();
    expect(await states(), "before").toEqual([false, false, false, true]);
    expect(await isHydrated(), "hydrated").toBe(false);
    scripts.resolve();
    await expect.poll(isHydrated).toBe(true);
    await expect.poll(states).toEqual(atTheStart);
    await page.unroute(/\.js(?:\?|$)/);
    await focusOn(browser, readOnlySectionId, component);
    await caption(browser, component, "Early press: after. Hydration put each control back.");
    await pressEach();
    expect(await states()).toEqual(atTheStart);
    await caption(browser, component, "Pressed again: nothing changed.");
  });
});
