import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  numberInputSectionId,
  numberLogNames,
  numberNames,
  outsideButtonName,
} from "#/src/sections/number-input-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/NumberInputSection.tsx"));

const component = "NumberInput";

describe("the number inputs of the playground", () => {
  test("write a price as it is typed, step it with keys and controls, and keep it inside its bounds", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, numberInputSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, numberInputSectionId);
    const named = (name: string) => section.getByLabel(name, { exact: true });
    const textOf = (name: string) => () => named(name).inputValue();
    const controls = section.locator('[data-direction="up"]');

    const price = named(numberNames.price);
    await caption(browser, component, "Before: the price is written with two decimals.");
    expect(await textOf(numberNames.price)()).toBe("$1,234.50");
    await price.click();
    await page.keyboard.press("ArrowUp");
    await expect.poll(textOf(numberNames.price)).toBe("$1,234.75");
    await price.fill("");
    await price.pressSequentially("98765.4", { delay: 60 });
    await expect.poll(textOf(numberNames.price)).toBe("$98,765.40");
    await caption(browser, component, "After the typing: the separators follow each digit.");

    const seats = named(numberNames.plain);
    await seats.click();
    await controls.first().click();
    await expect.poll(textOf(numberNames.plain)).toBe("0");
    await controls.first().click();
    await expect.poll(textOf(numberNames.plain)).toBe("1");
    expect(await seats.evaluate((node) => node === document.activeElement)).toBe(true);
    await caption(browser, component, "A press of the control steps, and the field keeps focus.");
    await seats.fill("12");
    await page.keyboard.press("Tab");
    await expect.poll(textOf(numberNames.plain)).toBe("8");
    expect(await controls.first().isDisabled()).toBe(true);
    await caption(browser, component, "12 is past max: leaving the field brings it to 8.");

    const percent = named(numberNames.strict);
    await percent.click();
    await percent.pressSequentially("150", { delay: 60 });
    await expect.poll(textOf(numberNames.strict)).toBe("15%");
    await caption(
      browser,
      component,
      "clampBehavior strict: the key that would pass 100 is refused.",
    );
  });

  test("give their app each number, take steps from a button outside, and hold a big integer", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, numberInputSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, numberInputSectionId);
    const named = (name: string) => section.getByLabel(name, { exact: true });

    await caption(browser, component, "Before: the app holds 20 degrees.");
    expect(await named(numberNames.held).inputValue()).toBe("20 °C");
    await named(numberNames.held).click();
    await page.keyboard.press("Shift+ArrowUp");
    await expect.poll(() => named(numberNames.held).inputValue()).toBe("30 °C");
    await section.getByText("The app holds 30", { exact: true }).waitFor();
    await caption(browser, component, "After Shift and an arrow: ten steps, and the app holds 30.");

    await section.getByRole("button", { name: outsideButtonName, exact: true }).click();
    await expect.poll(() => named(numberNames.outside).inputValue()).toBe("1");
    await caption(browser, component, "handlersRef: a button outside takes the step.");

    await named(numberNames.serial).click();
    await page.keyboard.press("ArrowUp");
    await expect.poll(() => named(numberNames.serial).inputValue()).toBe("9007199254740994");
    await caption(browser, component, "A bigint keeps every digit.");

    expect(await named(numberNames.disabled).isDisabled()).toBe(true);
    await caption(browser, component, "The disabled field takes no step.");
  });

  test("write other separators and groups, refuse what the app refuses, and keep the zeros of a code", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, numberInputSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, numberInputSectionId);
    const named = (name: string) => section.getByLabel(name, { exact: true });
    const textOf = (name: string) => () => named(name).inputValue();

    const distance = named(numberNames.distance);
    await caption(browser, component, "Before: groups of two after the first three digits.");
    expect(await textOf(numberNames.distance)()).toBe("12.34.567,5 m");
    await distance.click();
    await page.keyboard.press("Alt+ArrowUp");
    await expect.poll(textOf(numberNames.distance)).toBe("12.34.568 m");
    await page.keyboard.press("PageUp");
    await expect.poll(textOf(numberNames.distance)).toBe("12.35.568 m");
    await caption(browser, component, "Alt steps by a half, and PageUp by a thousand.");

    const floor = named(numberNames.floor);
    await floor.click();
    await page.keyboard.press("ArrowUp");
    await expect.poll(textOf(numberNames.floor)).toBe("11");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await expect.poll(() => named(numberLogNames.end).textContent()).toBe("top");
    await expect.poll(() => named(numberLogNames.digits).textContent()).toBe("12");
    await caption(browser, component, "An empty field starts at 11, and a step past 12 is told.");
    await floor.fill("");
    await floor.pressSequentially("-4.", { delay: 60 });
    await expect.poll(textOf(numberNames.floor)).toBe("");
    await caption(browser, component, "No minus, no point, and no floor 4.");

    const code = named(numberNames.code);
    await code.click();
    await code.pressSequentially("0042", { delay: 60 });
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Tab");
    await expect.poll(textOf(numberNames.code)).toBe("0042");
    await caption(browser, component, "The code keeps its zeros, and an arrow does not step it.");
  });

  test("a held press on a phone repeats the step and opens no keyboard", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    await page.setViewportSize({ width: 390, height: 844 });
    await focusOn(browser, numberInputSectionId, component);
    const section = inSection(page, numberInputSectionId);
    const portion = section.getByLabel(numberNames.portion, { exact: true });
    const plus = section.locator('[data-side="end"][data-direction="up"]');
    const box = await plus.boundingBox();
    if (box === null) throw new Error("the control takes no space on the page.");
    await caption(browser, component, "A phone. The plus fills the whole end of the field.");
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(36);
    const touch = { pointerType: "touch", isPrimary: true, button: 0, buttons: 1 };
    await plus.dispatchEvent("pointerdown", touch);
    await plus.dispatchEvent("touchstart");
    await expect.poll(async () => Number(await portion.inputValue())).toBeGreaterThan(5);
    await plus.dispatchEvent("touchend");
    await plus.dispatchEvent("pointerup", touch);
    const left = await portion.inputValue();
    await page.waitForTimeout(400);
    expect(await portion.inputValue()).toBe(left);
    expect(await portion.evaluate((node) => node === document.activeElement)).toBe(false);
    await caption(browser, component, "The number ran up while held, and stopped at the release.");
  });
});
