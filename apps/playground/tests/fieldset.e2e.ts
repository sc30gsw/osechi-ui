import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/FieldsetSection.tsx"));

describe("Fieldset in a freshly hydrated page", () => {
  test("disabling the group disables its fields and its button and leaves them out of the form, and each setting changes the look", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "fieldset", "Fieldset");
    const section = inSection(playwrightPage(hydrated), "fieldset");
    const group = section.getByTestId("fieldset-live");
    const street = section.getByRole("textbox", { name: "Street", exact: true });
    const city = section.getByRole("textbox", { name: "City", exact: true });
    const lookUp = section.getByRole("button", { name: "Look up", exact: true });
    const sent = section.getByRole("status");
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const styleOf = (property: string) =>
      group.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);

    await caption(browser, "Fieldset", "Disabled: before (off). The fields and the button work.");
    expect(await street.isEnabled()).toBe(true);
    await lookUp.click();
    await expect.poll(() => sent.textContent()).toBe("looked up");
    await press("Send");
    await expect.poll(() => sent.textContent()).toBe("street and city");

    await press("Disabled");
    await expect.poll(() => street.isDisabled()).toBe(true);
    expect(await city.isDisabled()).toBe(true);
    expect(await lookUp.isDisabled()).toBe(true);
    await caption(
      browser,
      "Fieldset",
      "Disabled: after (on). Both fields and the button inside are off.",
    );
    await lookUp.click({ force: true });
    await press("Send");
    await expect.poll(() => sent.textContent()).toBe("nothing");
    await caption(browser, "Fieldset", "Disabled: after (on). Send leaves the group's values out.");
    await press("Disabled");
    await expect.poll(() => street.isEnabled()).toBe(true);

    await caption(
      browser,
      "Fieldset",
      "Filled: before (off). The group has the colour of the page.",
    );
    const page = await styleOf("background-color");
    await press("Filled");
    await expect.poll(() => styleOf("background-color")).not.toBe(page);
    expect(await styleOf("border-top-width")).toBe("1px");
    await caption(browser, "Fieldset", "Filled: after (on). The group is a lighter surface.");

    await caption(browser, "Fieldset", "Round corners: before (off). The corners are 6px.");
    expect(await styleOf("border-top-left-radius")).toBe("6px");
    await press("Round corners");
    await expect.poll(() => styleOf("border-top-left-radius")).toBe("12px");
    await caption(browser, "Fieldset", "Round corners: after (on). The corners are 12px.");

    await caption(browser, "Fieldset", "Unstyled: before (off). A line runs around the group.");
    await press("Unstyled");
    await expect.poll(() => styleOf("border-top-width")).toBe("0px");
    expect(await styleOf("padding-left")).toBe("0px");
    await caption(
      browser,
      "Fieldset",
      "Unstyled: after (on). Only the legend and the fields are left.",
    );
    await press("Unstyled");

    await caption(browser, "Fieldset", "Legend: before (on). The group is named Delivery address.");
    const named = section.getByRole("group", { name: "Delivery address", exact: true });
    expect(await named.count()).toBe(1);
    await press("Legend");
    await expect.poll(() => named.count()).toBe(0);
    await caption(
      browser,
      "Fieldset",
      "Legend: after (off). The line closes and the group has no name.",
    );
  });
});
