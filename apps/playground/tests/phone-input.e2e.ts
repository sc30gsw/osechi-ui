import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator } from "playwright";
import {
  noCountryName,
  officePortal,
  phoneInputSectionId,
  phoneNames,
  phonePortal,
  searchName,
} from "#/src/sections/phone-input-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/PhoneInputSection.tsx"));

const component = "PhoneInput";

describe("the phone inputs of the playground", () => {
  test("write a number in the format of its country, which the digits and the list choose", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, phoneInputSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, phoneInputSectionId);
    const phone = section.getByLabel(phoneNames.mobile, { exact: true });
    const portal = inSection(page, phonePortal);
    const country = section.getByRole("combobox").first();
    const text = () => phone.inputValue();
    const chosen = () => country.getAttribute("aria-label");

    const typed = { image: "type-a-number", parts: [phone, country] };
    await caption(browser, component, "入力する前：国はまだなく、地球の絵が出る。", typed);
    expect(await chosen()).toBe(noCountryName);
    await phone.click();
    await page.keyboard.type("+12025551234", { delay: 40 });
    await expect.poll(text).toBe("+1 (202) 555-1234");
    expect(await chosen()).toBe("United States");
    await section
      .getByText("The number is +12025551234 in United States", { exact: true })
      .waitFor();
    await caption(browser, component, "入力した後：国が決まり、番号に区切りが付いた。", typed);

    await country.click();
    const search = portal.getByPlaceholder(searchName);
    await expect.poll(() => search.evaluate((node) => node === document.activeElement)).toBe(true);
    const list = portal.getByRole("listbox");
    const dropdown = portal.locator(".osechi-PhoneInput-dropdown");
    const picked = { image: "pick-a-country", parts: [phone, country, dropdown] };
    await caption(browser, component, "国のボタンを押した後：よく使う国が線の上に並ぶ。", picked);
    await page.keyboard.type("united k", { delay: 40 });
    await expect.poll(() => list.getByRole("option").count()).toBe(1);
    await page.keyboard.press("Enter");
    await expect.poll(chosen).toBe("United Kingdom");
    await expect.poll(text).toBe("+44 2025 551234");
    await expect.poll(() => phone.evaluate((node) => node === document.activeElement)).toBe(true);
    await caption(browser, component, "英国を選んだ後：番号は残り、国番号が変わった。", picked);
  });

  test("show the round flag of each country in the list and of the chosen one in the button", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, phoneInputSectionId, component);
    const page = playwrightPage(hydrated);
    const country = inSection(page, phoneInputSectionId).getByRole("combobox").nth(1);
    const options = inSection(page, officePortal).getByRole("option");
    const flagOf = (part: Locator) =>
      part
        .locator("img")
        .evaluateAll((images) =>
          images.map((image) =>
            image instanceof HTMLImageElement && image.naturalWidth > 0 ? image.src : "no flag",
          ),
        );

    const unitedStates = await flagOf(country);
    await country.click();
    await expect.poll(() => options.count()).toBe(4);
    const offered = await flagOf(options);
    expect(offered).not.toContain("no flag");
    expect(new Set(offered).size).toBe(4);
    const chosen = { image: "choose-by-flag", parts: [country, options.first()] };
    await caption(browser, component, "選ぶ前：国の一覧にも丸い国旗が並ぶ。", chosen);

    await options.filter({ hasText: "Canada" }).click();
    await expect.poll(() => country.getAttribute("aria-label")).toBe("Canada");
    const canada = await flagOf(country);
    expect(canada).not.toEqual(unitedStates);
    expect(offered).toEqual(expect.arrayContaining([...canada, ...unitedStates]));
    await caption(browser, component, "カナダを選んだ後：ボタンの国旗が変わった。", {
      image: "choose-by-flag",
      parts: [country],
    });
  });

  test("take an extension, keep what the app refuses out, and give the app a national number", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, phoneInputSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, phoneInputSectionId);
    const named = (name: string) => section.getByLabel(name, { exact: true });
    const textOf = (name: string) => () => named(name).inputValue();

    const office = { image: "extension-and-flag", parts: [named(phoneNames.office)] };
    const held = { image: "the-app-refuses-digits", parts: [named(phoneNames.held)] };
    const national = { image: "national-number", parts: [named(phoneNames.national)] };
    await caption(browser, component, "入力する前：旗と国番号だけが見える。", office);
    await named(phoneNames.office).click();
    await page.keyboard.press("End");
    await page.keyboard.type("2025551234x12", { delay: 40 });
    await section.getByText(/^Call \+1 \(202\) 555-1234 ?x12$/).waitFor();
    await caption(browser, component, "入力した後：x の後の内線番号も届いた。", office);

    expect(await textOf(phoneNames.held)()).toBe("+1 (202) 555-1234");
    await caption(browser, component, "入力する前：アプリが番号を持つ。", held);
    await named(phoneNames.held).click();
    await page.keyboard.press("End");
    await page.keyboard.type("5", { delay: 40 });
    await expect.poll(textOf(phoneNames.held)).toBe("+1 (202) 555-1234");
    await page.keyboard.press("Backspace");
    await section.getByText("The app holds +1202555123", { exact: true }).waitFor();
    await expect.poll(textOf(phoneNames.held)).toBe("+1 (202) 555-123");
    await caption(browser, component, "1 文字消した後：アプリの番号も短くなった。", held);

    await caption(browser, component, "入力する前：国番号は見えない。", national);
    await named(phoneNames.national).click();
    await page.keyboard.type("07911123456", { delay: 40 });
    await expect.poll(textOf(phoneNames.national)).toBe("7911 123456");
    await section.getByText("The app reads 7911123456", { exact: true }).waitFor();
    await caption(
      browser,
      component,
      "入力した後：先頭の 0 と国番号のない番号が届いた。",
      national,
    );

    const local = { image: "own-country-names", parts: [named(phoneNames.local)] };
    const countryNamed = (name: string) => section.getByRole("combobox", { name, exact: true });
    await caption(browser, component, "入力する前：国はまだない。", local);
    await named(phoneNames.local).click();
    await page.keyboard.type("+12025551234", { delay: 40 });
    await countryNamed("Kanada").waitFor();
    await named(phoneNames.local).fill("+4930123456");
    await countryNamed("Deutschland").waitFor();
    await caption(browser, component, "番号を変えた後：国の名前はアプリが決めたドイツ語。", local);

    expect(await named(phoneNames.disabled).isDisabled()).toBe(true);
  });

  test("a phone's keyboard, which sends no keys, still fills the number, and a finger picks a country", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    await page.setViewportSize({ width: 390, height: 844 });
    await focusOn(browser, phoneInputSectionId, component);
    const section = inSection(page, phoneInputSectionId);
    const phone = section.getByLabel(phoneNames.mobile, { exact: true });
    const portal = inSection(page, phonePortal);
    const country = section.getByRole("combobox").first();
    const list = portal.getByRole("listbox");
    const dropdown = portal.locator(".osechi-PhoneInput-dropdown");
    const filled = { image: "on-a-phone", parts: [phone, country, dropdown] };
    await caption(browser, component, "電話の画面。候補を選ぶ前：欄は空。", filled);
    await phone.fill("+819012345678");
    await expect.poll(() => country.getAttribute("aria-label")).toBe("Japan");
    await section.getByText("The number is +819012345678 in Japan", { exact: true }).waitFor();
    await caption(browser, component, "候補を選んだ後：日本の番号になった。", filled);
    await country.click();
    await list.waitFor();
    const box = await list.boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(390);
    await caption(browser, component, "国のボタンを押した後：一覧は画面に収まる。", filled);
  });
});
