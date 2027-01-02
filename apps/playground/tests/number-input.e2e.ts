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
    const typed = { image: "type-a-price", parts: [price] };
    await caption(browser, component, "入力する前：小数は 2 けた。", typed);
    expect(await textOf(numberNames.price)()).toBe("$1,234.50");
    await price.click();
    await page.keyboard.press("ArrowUp");
    await expect.poll(textOf(numberNames.price)).toBe("$1,234.75");
    await price.fill("");
    await price.pressSequentially("98765.4", { delay: 60 });
    await expect.poll(textOf(numberNames.price)).toBe("$98,765.40");
    await caption(browser, component, "入力した後：区切りが数字に合わせて付いた。", typed);

    const seats = named(numberNames.plain);
    const stepped = { image: "press-a-control", parts: [seats, controls.first()] };
    const clamped = { image: "past-the-maximum", parts: [seats] };
    await caption(browser, component, "ボタンを押す前：欄は空。", stepped);
    await seats.click();
    await controls.first().click();
    await expect.poll(textOf(numberNames.plain)).toBe("0");
    await controls.first().click();
    await expect.poll(textOf(numberNames.plain)).toBe("1");
    expect(await seats.evaluate((node) => node === document.activeElement)).toBe(true);
    await caption(
      browser,
      component,
      "上のボタンを 2 回押した後：1 になり、フォーカスは残る。",
      stepped,
    );
    await seats.fill("12");
    await caption(browser, component, "離れる前：上限 8 を超える 12 を入れた。", clamped);
    await page.keyboard.press("Tab");
    await expect.poll(textOf(numberNames.plain)).toBe("8");
    expect(await controls.first().isDisabled()).toBe(true);
    await caption(browser, component, "離れた後：上限の 8 に直った。", clamped);

    const percent = named(numberNames.strict);
    const strict = { image: "strict-bounds", parts: [percent] };
    await caption(browser, component, "入力する前：割合の欄。", strict);
    await percent.click();
    await percent.pressSequentially("150", { delay: 60 });
    await expect.poll(textOf(numberNames.strict)).toBe("15%");
    await caption(
      browser,
      component,
      "150 と打った後：strict なので 100 を超える 0 は入らない。",
      strict,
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

    const held = { image: "the-app-holds", parts: [named(numberNames.held)] };
    const outside = {
      image: "a-button-outside",
      parts: [
        named(numberNames.outside),
        section.getByRole("button", { name: outsideButtonName, exact: true }),
      ],
    };
    const serial = { image: "a-big-integer", parts: [named(numberNames.serial)] };
    await caption(browser, component, "押す前：アプリは 20 度を持つ。", held);
    expect(await named(numberNames.held).inputValue()).toBe("20 °C");
    await named(numberNames.held).click();
    await page.keyboard.press("Shift+ArrowUp");
    await expect.poll(() => named(numberNames.held).inputValue()).toBe("30 °C");
    await section.getByText("The app holds 30", { exact: true }).waitFor();
    await caption(browser, component, "Shift と矢印を押した後：10 増えて 30。", held);

    await caption(browser, component, "外のボタンを押す前：欄は空。", outside);
    await section.getByRole("button", { name: outsideButtonName, exact: true }).click();
    await expect.poll(() => named(numberNames.outside).inputValue()).toBe("1");
    await caption(browser, component, "外のボタンを押した後：handlersRef で 1 増えた。", outside);

    await caption(browser, component, "矢印キーの前：大きな整数。", serial);
    await named(numberNames.serial).click();
    await page.keyboard.press("ArrowUp");
    await expect.poll(() => named(numberNames.serial).inputValue()).toBe("9007199254740994");
    await caption(browser, component, "矢印キーの後：bigint なので最後のけたまで正しい。", serial);

    expect(await named(numberNames.disabled).isDisabled()).toBe(true);
    await caption(browser, component, "無効の欄は増減できない。");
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
    const stepped = { image: "own-steps", parts: [distance] };
    await distance.evaluate((node) => node.scrollIntoView({ block: "center" }));
    await caption(browser, component, "キーの前：最初の 3 けたの先は 2 けた区切り。", stepped);
    expect(await textOf(numberNames.distance)()).toBe("12.34.567,5 m");
    await distance.click();
    await page.keyboard.press("Alt+ArrowUp");
    await expect.poll(textOf(numberNames.distance)).toBe("12.34.568 m");
    await page.keyboard.press("PageUp");
    await expect.poll(textOf(numberNames.distance)).toBe("12.35.568 m");
    await caption(browser, component, "キーの後：Alt で 0.5、PageUp で 1000 増えた。", stepped);

    const floor = named(numberNames.floor);
    const told = { image: "start-and-end", parts: [floor, named(numberLogNames.end)] };
    const refused = { image: "refused-keys", parts: [floor] };
    await floor.evaluate((node) => node.scrollIntoView({ block: "center" }));
    await caption(browser, component, "矢印キーの前：欄は空。", told);
    await floor.click();
    await page.keyboard.press("ArrowUp");
    await expect.poll(textOf(numberNames.floor)).toBe("11");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await expect.poll(() => named(numberLogNames.end).textContent()).toBe("top");
    await expect.poll(() => named(numberLogNames.digits).textContent()).toBe("12");
    await caption(browser, component, "矢印キーの後：11 から始まり、12 の先は上限と伝わる。", told);
    await floor.fill("");
    await caption(browser, component, "打つ前：欄を空にした。", refused);
    await floor.pressSequentially("-4.", { delay: 60 });
    await expect.poll(textOf(numberNames.floor)).toBe("");
    await caption(browser, component, "-4. と打った後：どの文字も入らない。", refused);

    const code = named(numberNames.code);
    const coded = { image: "leading-zeros", parts: [code] };
    await code.evaluate((node) => node.scrollIntoView({ block: "center" }));
    await caption(browser, component, "打つ前：コードの欄。", coded);
    await code.click();
    await code.pressSequentially("0042", { delay: 60 });
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Tab");
    await expect.poll(textOf(numberNames.code)).toBe("0042");
    await caption(
      browser,
      component,
      "0042 と打った後：先頭の 0 が残り、矢印でも変わらない。",
      coded,
    );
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
    const ran = { image: "hold-on-a-phone", parts: [portion, plus] };
    await caption(browser, component, "電話の画面。押す前：＋ が欄の端いっぱいにある。", ran);
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(36);
    const touch = { pointerType: "touch", isPrimary: true, button: 0, buttons: 1 };
    const finger = (type: string) =>
      plus.evaluate((node, name) => node.dispatchEvent(new Event(name, { bubbles: true })), type);
    await plus.dispatchEvent("pointerdown", touch);
    await finger("touchstart");
    await expect.poll(async () => Number(await portion.inputValue())).toBeGreaterThan(5);
    await finger("touchend");
    await plus.dispatchEvent("pointerup", touch);
    const left = await portion.inputValue();
    await page.waitForTimeout(400);
    expect(await portion.inputValue()).toBe(left);
    expect(await portion.evaluate((node) => node === document.activeElement)).toBe(false);
    await caption(browser, component, "指を離した後：押す間に増え、離すと止まった。", ran);
  });
});
