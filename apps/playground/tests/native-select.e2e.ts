import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  nativeSelectNames,
  nativeSelectSectionId,
  type nativeSelectToggles,
} from "#/src/sections/native-select-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/NativeSelectSection.tsx"));

const component = "NativeSelect";

describe("the native selects of the playground", () => {
  test("a choice reaches the app and stays only when the app takes it, and each setting changes the select", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, nativeSelectSectionId, component);
    const section = inSection(playwrightPage(hydrated), nativeSelectSectionId);
    const live = section.getByRole("combobox", { name: nativeSelectNames.live, exact: true });
    const field = section.locator(".osechi-NativeSelect-root").first();
    const icon = field.locator('[data-position="right"]');
    const asked = section.getByRole("status");
    const press = (name: (typeof nativeSelectToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    const styleOf = (property: string) =>
      live.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);

    await caption(browser, component, "Choose: before. Osaka, the app's value, is shown.");
    expect(await live.inputValue()).toBe("Osaka");
    await live.selectOption("Kyoto");
    await expect.poll(() => asked.textContent()).toBe("Kyoto");
    expect(await live.inputValue()).toBe("Kyoto");
    await caption(browser, component, "Choose: after. The app took Kyoto, and it is shown.");

    await caption(browser, component, "Refuse: before (off). The app takes each choice.");
    await press("Refuse the choice");
    await live.selectOption("Tokyo");
    await expect.poll(() => asked.textContent()).toBe("Tokyo");
    await expect.poll(() => live.inputValue()).toBe("Kyoto");
    await caption(
      browser,
      component,
      "Refuse: after (on). Tokyo was asked for, and Kyoto is still shown.",
    );
    await press("Refuse the choice");

    await caption(
      browser,
      component,
      "Disabled: before (off). The select and its arrow are solid.",
    );
    expect(await styleOf("opacity")).toBe("1");
    await press("Turn the select off");
    await expect.poll(() => live.isDisabled()).toBe(true);
    expect(await styleOf("opacity")).toBe("0.5");
    await caption(browser, component, "Disabled: after (on). Both are half as strong.");
    await press("Turn the select off");

    await caption(browser, component, "Error: before (off). There is no message.");
    await press("Show the error");
    await expect.poll(() => live.getAttribute("aria-invalid")).toBe("true");
    expect(await field.textContent()).toContain("We do not deliver there");
    await caption(browser, component, "Error: after (on). A red line and a message show.");
    await press("Show the error");

    await caption(browser, component, "Filled: before (off). The select is a white field.");
    const page = await styleOf("background-color");
    await press("Fill the select");
    await expect.poll(() => styleOf("background-color")).not.toBe(page);
    await caption(
      browser,
      component,
      "Filled: after (on). The select is a grey field with no shadow.",
    );
    await press("Fill the select");

    await caption(browser, component, "Size: before (sm).");
    const small = Number.parseFloat(await styleOf("height"));
    await press("Enlarge the select");
    await expect
      .poll(async () => Number.parseFloat(await styleOf("height")))
      .toBeGreaterThan(small);
    await caption(browser, component, "Size: after (xl). The select and its arrow are larger.");
    await press("Enlarge the select");

    await caption(browser, component, "Right section: before (off). The arrow is there.");
    expect(await icon.locator("svg").count()).toBe(1);
    await press("Put a pin at the right");
    await expect.poll(() => icon.locator("svg").count()).toBe(0);
    await caption(browser, component, "Right section: after (on). A pin takes the arrow's place.");
  });

  test("the first choices come from the server, a form reset brings them back, and a disabled option cannot be chosen", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, nativeSelectSectionId, component);
    const section = inSection(playwrightPage(hydrated), nativeSelectSectionId);
    const pickup = section.getByRole("combobox", { name: nativeSelectNames.default, exact: true });
    const several = section.getByRole("listbox", { name: nativeSelectNames.multiple, exact: true });
    const language = section.getByRole("combobox", {
      name: nativeSelectNames.children,
      exact: true,
    });
    const chosen = () =>
      several.evaluate((node) =>
        [...(node as HTMLSelectElement).selectedOptions].map((option) => option.value),
      );
    const values = async () => [
      await pickup.inputValue(),
      await chosen(),
      await language.inputValue(),
    ];
    const first = ["Kyoto", ["Sapporo", "Fukuoka"], "ja"];

    await caption(browser, component, "Reset: before. The first choices are shown.");
    expect(await values()).toEqual(first);
    expect(
      await pickup.getByRole("option", { name: "Nara (closed)", exact: true }).isDisabled(),
    ).toBe(true);
    await pickup.selectOption("Tokyo");
    await several.selectOption(["Sendai"]);
    await language.selectOption("en");
    expect(await values()).toEqual(["Tokyo", ["Sendai"], "en"]);
    await caption(browser, component, "Then the user chooses others.");
    await section
      .getByRole("button", { name: "Bring the first choices back", exact: true })
      .click();
    await expect.poll(values).toEqual(first);
    await caption(browser, component, "Reset: after. The first choices are back.");
  });
});
