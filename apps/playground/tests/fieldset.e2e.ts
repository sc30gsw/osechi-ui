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
    const legend = group.getByText("Delivery address", { exact: true });
    const disabled = { image: "disabled", parts: [street, city, lookUp] };
    const onTheBorder = { image: "legend-on-the-border", parts: [legend, street] };
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const styleOf = (property: string) =>
      group.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);

    await caption(
      browser,
      "Fieldset",
      "Disabled を押す前（オフ）：入力欄とボタンを使える。",
      disabled,
    );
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
      "Disabled を押した後（オン）：2 つの入力欄と中のボタンを使えない。",
      disabled,
    );
    await lookUp.click({ force: true });
    await press("Send");
    await expect.poll(() => sent.textContent()).toBe("nothing");
    await caption(
      browser,
      "Fieldset",
      "Disabled を押した後（オン）：Send を押しても、中の値は送られない。",
    );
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
      "Legend on the border を押す前（オフ）：見出しはカードの中。",
      onTheBorder,
    );
    expect(await legendOverTheCard()).toBe(25);
    await press("Legend on the border");
    await expect.poll(legendOverTheCard).toBe(0);
    await caption(
      browser,
      "Fieldset",
      "Legend on the border を押した後（オン）：見出しは上の枠線の上。",
      onTheBorder,
    );
    await press("Legend on the border");
    await expect.poll(legendOverTheCard).toBe(25);

    const edgesOf = (field: typeof street) =>
      field.evaluate((input) => {
        const label = document.querySelector(`label[for="${input.id}"]`);
        if (label === null) throw new Error("The field has no label.");
        return [label, input].map((part) => {
          const { top, bottom } = part.getBoundingClientRect();
          return { top, bottom };
        });
      });
    const twoColumns = { image: "two-columns", parts: [street, city] };
    await caption(
      browser,
      "Fieldset",
      "Two columns を押す前（オフ）：City は Street の下。",
      twoColumns,
    );
    expect(await edgesOf(city)).not.toEqual(await edgesOf(street));
    await press("Two columns");
    await expect.poll(() => styleOf("display")).toBe("grid");
    expect(await edgesOf(city)).toEqual(await edgesOf(street));
    await caption(
      browser,
      "Fieldset",
      "Two columns を押した後（オン）：City は Street の右で、同じ行。",
      twoColumns,
    );

    const borderInGrid = { image: "legend-in-two-columns", parts: [legend, street] };
    await caption(
      browser,
      "Fieldset",
      "2 列で Legend on the border を押す前：見出しはカードの中。",
      borderInGrid,
    );
    await press("Legend on the border");
    await expect.poll(legendOverTheCard).toBe(0);
    expect(await edgesOf(city)).toEqual(await edgesOf(street));
    await caption(
      browser,
      "Fieldset",
      "2 列で Legend on the border を押した後：見出しは枠線の上。Street は左の列のまま。",
      borderInGrid,
    );

    const cityError = { image: "error-on-city", parts: [street, city] };
    await caption(
      browser,
      "Fieldset",
      "Error on City を押す前（オフ）：2 つの入力欄は同じ行。",
      cityError,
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
      "Error on City を押した後（オン）：City の下にエラーが出る。2 つの入力欄は同じ行のまま。",
      cityError,
    );
    await press("Error on City");
    await press("Legend on the border");
    await press("Two columns");
    await expect.poll(() => styleOf("display")).toBe("block");

    await caption(browser, "Fieldset", "Filled を押す前（オフ）：白いカードに灰色の入力欄。");
    const card = await styleOf("background-color");
    await press("Filled");
    await expect.poll(() => styleOf("background-color")).not.toBe(card);
    expect(await styleOf("border-bottom-width")).toBe("1px");
    await caption(browser, "Fieldset", "Filled を押した後（オン）：灰色の面に白い入力欄。");

    await caption(browser, "Fieldset", "Small corners を押す前（オフ）：角の丸みは 24px。");
    expect(Number.parseFloat(await styleOf("border-bottom-left-radius"))).toBe(24);
    await press("Small corners");
    await expect.poll(() => styleOf("border-bottom-left-radius")).toBe("6px");
    await caption(browser, "Fieldset", "Small corners を押した後（オン）：角の丸みは 6px。");

    await caption(browser, "Fieldset", "Unstyled を押す前（オフ）：グループは 1 つの面。");
    await press("Unstyled");
    await expect.poll(() => styleOf("border-bottom-width")).toBe("0px");
    expect(await styleOf("padding-left")).toBe("0px");
    await caption(browser, "Fieldset", "Unstyled を押した後（オン）：見出しと入力欄だけが残る。");
    await press("Unstyled");

    await caption(
      browser,
      "Fieldset",
      "Legend を押す前（オン）：グループの名前は Delivery address。",
    );
    const named = section.getByRole("group", { name: "Delivery address", exact: true });
    expect(await named.count()).toBe(1);
    await press("Legend");
    await expect.poll(() => named.count()).toBe(0);
    await caption(
      browser,
      "Fieldset",
      "Legend を押した後（オフ）：入力欄が上に詰まり、グループの名前はない。",
    );
  });
});
