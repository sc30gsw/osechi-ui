import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  clearButtonName,
  maskInputSectionId,
  maskNames,
} from "#/src/sections/mask-input-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/MaskInputSection.tsx"));

const component = "MaskInput";

describe("the mask inputs of the playground", () => {
  test("write the plain characters of a phone number as its digits are typed, erased and undone", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, maskInputSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, maskInputSectionId);
    const phone = section.getByLabel(maskNames.phone, { exact: true });
    const text = () => phone.inputValue();

    await caption(browser, component, "Before: the field is empty.");
    expect(await text()).toBe("");
    await phone.click();
    await expect.poll(text).toBe("(___) ___-____");
    await caption(browser, component, "The focus shows the slots of the mask.");
    await page.keyboard.type("12x34", { delay: 60 });
    await expect.poll(text).toBe("(123) 4__-____");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await expect.poll(text).toBe("(12_) ___-____");
    await page.keyboard.press("Control+z");
    await page.keyboard.press("Control+z");
    await expect.poll(text).toBe("(123) 4__-____");
    await page.keyboard.type("567890", { delay: 60 });
    await expect.poll(text).toBe("(123) 456-7890");
    await section.getByText("The number is 1234567890", { exact: true }).waitFor();
    await caption(browser, component, "After the last digit: the app hears the digits alone.");
  });

  test("change the mask with the value, clear a date that is not complete, and keep what the app holds", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, maskInputSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, maskInputSectionId);
    const named = (name: string) => section.getByLabel(name, { exact: true });
    const textOf = (name: string) => () => named(name).inputValue();

    await caption(browser, component, "Before: the expiry shows its slots without the focus.");
    expect(await textOf(maskNames.expiry)()).toBe("MM/YY");
    await named(maskNames.expiry).click();
    await page.keyboard.type("1", { delay: 60 });
    await expect.poll(textOf(maskNames.expiry)).toBe("1M/YY");
    await page.keyboard.press("Tab");
    await expect.poll(textOf(maskNames.expiry)).toBe("MM/YY");
    await caption(browser, component, "After leaving: autoClear dropped the half of a date.");

    await page.keyboard.type("378282246310005", { delay: 30 });
    await expect.poll(textOf(maskNames.card)).toBe("3782 822463 10005");
    await caption(browser, component, "A card that starts with 3 gets a mask of its own.");
    await section.getByRole("button", { name: clearButtonName, exact: true }).click();
    await expect.poll(textOf(maskNames.card)).toBe("");

    await named(maskNames.plate).click();
    expect(await textOf(maskNames.plate)()).toBe("");
    await page.keyboard.type("aic1234", { delay: 60 });
    await expect.poll(textOf(maskNames.plate)).toBe("AC-1234");
    await section.getByText("The plate reads AC-1234", { exact: true }).waitFor();
    await caption(browser, component, "transform writes capitals, and a token leaves out the I.");

    expect(await textOf(maskNames.held)()).toBe("100-0001");
    await named(maskNames.held).click();
    await page.keyboard.press("End");
    await page.keyboard.press("Backspace");
    await section.getByText("The app holds 100000", { exact: true }).waitFor();
    expect(await named(maskNames.disabled).isDisabled()).toBe(true);
    await caption(browser, component, "The app holds the digits without the mask.");
  });

  test("a phone's keyboard, which sends no keys, still fills the mask", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    await page.setViewportSize({ width: 390, height: 844 });
    await focusOn(browser, maskInputSectionId, component);
    const section = inSection(page, maskInputSectionId);
    const phone = section.getByLabel(maskNames.phone, { exact: true });
    const box = await phone.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(40);
    await caption(browser, component, "A phone. Its suggestion writes the whole number at once.");
    await phone.fill("1234567890");
    await expect.poll(() => phone.inputValue()).toBe("(123) 456-7890");
    await caption(browser, component, "The number took the plain characters of the mask.");
  });
});
