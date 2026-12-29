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

    const legendOverTheCard = () =>
      group.evaluate((fieldset) => {
        const legend = fieldset.querySelector("legend > *");
        if (legend === null) throw new Error("The group has no legend.");
        return legend.getBoundingClientRect().top - fieldset.getBoundingClientRect().top;
      });
    await caption(
      browser,
      "Fieldset",
      "Legend on the border: before (off). The legend is inside the card.",
    );
    expect(await legendOverTheCard()).toBe(25);
    await press("Legend on the border");
    await expect.poll(legendOverTheCard).toBe(0);
    await caption(
      browser,
      "Fieldset",
      "Legend on the border: after (on). The legend is on the top line of the card.",
    );
    await press("Legend on the border");
    await expect.poll(legendOverTheCard).toBe(25);

    await caption(
      browser,
      "Fieldset",
      "Filled: before (off). The group is a white card with grey fields.",
    );
    const card = await styleOf("background-color");
    await press("Filled");
    await expect.poll(() => styleOf("background-color")).not.toBe(card);
    expect(await styleOf("border-bottom-width")).toBe("1px");
    await caption(
      browser,
      "Fieldset",
      "Filled: after (on). The group is a grey area with white fields.",
    );

    await caption(browser, "Fieldset", "Small corners: before (off). The corners are 24px.");
    expect(Number.parseFloat(await styleOf("border-bottom-left-radius"))).toBe(24);
    await press("Small corners");
    await expect.poll(() => styleOf("border-bottom-left-radius")).toBe("6px");
    await caption(browser, "Fieldset", "Small corners: after (on). The corners are 6px.");

    await caption(browser, "Fieldset", "Unstyled: before (off). The group is an area of its own.");
    await press("Unstyled");
    await expect.poll(() => styleOf("border-bottom-width")).toBe("0px");
    expect(await styleOf("padding-left")).toBe("0px");
    await caption(
      browser,
      "Fieldset",
      "Unstyled: after (on). Only the legend and the fields are left.",
    );
    await press("Unstyled");

    await caption(browser, "Fieldset", "Two columns: before (off). City is under Street.");
    const edgesOf = (field: typeof street) =>
      field.evaluate((input) => {
        const label = document.querySelector(`label[for="${input.id}"]`);
        if (label === null) throw new Error("The field has no label.");
        return [label, input].map((part) => {
          const { top, bottom } = part.getBoundingClientRect();
          return { top, bottom };
        });
      });
    expect(await edgesOf(city)).not.toEqual(await edgesOf(street));
    await press("Legend on the border");
    await press("Two columns");
    await expect.poll(() => styleOf("display")).toBe("grid");
    expect(await edgesOf(city)).toEqual(await edgesOf(street));
    expect(await legendOverTheCard()).toBe(0);
    await caption(
      browser,
      "Fieldset",
      "Two columns: after (on). City is beside Street, on the same line.",
    );
    await press("Error on City");
    await expect
      .poll(() =>
        section.getByText("We do not deliver to this city yet", { exact: true }).isVisible(),
      )
      .toBe(true);
    expect(await edgesOf(city)).toEqual(await edgesOf(street));
    await caption(
      browser,
      "Fieldset",
      "Error on City: after (on). City is taller, and both fields stay on the same line.",
    );
    await press("Error on City");
    await press("Two columns");
    await press("Legend on the border");
    await expect.poll(() => styleOf("display")).toBe("block");

    await caption(browser, "Fieldset", "Legend: before (on). The group is named Delivery address.");
    const named = section.getByRole("group", { name: "Delivery address", exact: true });
    expect(await named.count()).toBe(1);
    await press("Legend");
    await expect.poll(() => named.count()).toBe(0);
    await caption(
      browser,
      "Fieldset",
      "Legend: after (off). The fields move up and the group has no name.",
    );
  });
});
