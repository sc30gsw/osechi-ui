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

    const typed = { image: "type-a-number", parts: [phone] };
    await caption(browser, component, "入力する前：欄は空。", typed);
    expect(await text()).toBe("");
    await phone.click();
    await expect.poll(text).toBe("(___) ___-____");
    await caption(browser, component, "フォーカスした時：マスクの枠が見える。", typed);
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
    await caption(browser, component, "最後の数字の後：アプリには数字だけが届いた。", typed);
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

    const expiry = { image: "clear-half-a-date", parts: [named(maskNames.expiry)] };
    const card = { image: "another-mask", parts: [named(maskNames.card)] };
    const plate = { image: "capitals-and-own-token", parts: [named(maskNames.plate)] };
    const held = { image: "the-app-holds-digits", parts: [named(maskNames.held)] };
    await caption(browser, component, "入力する前：フォーカスがなくても枠が見える。", expiry);
    expect(await textOf(maskNames.expiry)()).toBe("MM/YY");
    await named(maskNames.expiry).click();
    await page.keyboard.type("1", { delay: 60 });
    await expect.poll(textOf(maskNames.expiry)).toBe("1M/YY");
    await caption(browser, component, "入力の途中：1 文字だけ入れた。", expiry);
    await page.keyboard.press("Tab");
    await expect.poll(textOf(maskNames.expiry)).toBe("MM/YY");
    await caption(browser, component, "欄を離れた後：途中の日付は autoClear で消えた。", expiry);

    await caption(browser, component, "入力する前：カードの欄は空の枠。", card);
    await page.keyboard.type("378282246310005", { delay: 30 });
    await expect.poll(textOf(maskNames.card)).toBe("3782 822463 10005");
    await caption(browser, component, "入力した後：3 で始まるカードは区切りが変わった。", card);
    await section.getByRole("button", { name: clearButtonName, exact: true }).click();
    await expect.poll(textOf(maskNames.card)).toBe("");

    await named(maskNames.plate).click();
    expect(await textOf(maskNames.plate)()).toBe("");
    await caption(
      browser,
      component,
      "入力する前：showMaskOnFocus が false なので枠が出ない。",
      plate,
    );
    await page.keyboard.type("aic1234", { delay: 60 });
    await expect.poll(textOf(maskNames.plate)).toBe("AC-1234");
    await section.getByText("The plate reads AC-1234", { exact: true }).waitFor();
    await caption(browser, component, "入力した後：大文字になり、使えない I は入らない。", plate);

    expect(await textOf(maskNames.held)()).toBe("100-0001");
    await caption(browser, component, "消す前：アプリは 1000001 を持つ。", held);
    await named(maskNames.held).click();
    await page.keyboard.press("End");
    await page.keyboard.press("Backspace");
    await section.getByText("The app holds 100000", { exact: true }).waitFor();
    expect(await named(maskNames.disabled).isDisabled()).toBe(true);
    await caption(browser, component, "1 文字消した後：アプリは記号のない 100000 を持つ。", held);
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
    const filled = { image: "phone-suggestion", parts: [phone] };
    await caption(browser, component, "電話の画面。候補を選ぶ前：欄は空。", filled);
    await phone.fill("1234567890");
    await expect.poll(() => phone.inputValue()).toBe("(123) 456-7890");
    await caption(browser, component, "候補を選んだ後：番号に記号が付いた。", filled);
  });
});
