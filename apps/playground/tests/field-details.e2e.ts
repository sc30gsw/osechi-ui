import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator, Page } from "playwright";
import {
  type clearButtonSettings,
  type contentSettings,
  fieldDetailsSectionId,
  fieldNames,
  type fieldSettings,
} from "#/src/sections/field-details-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { styleOf } from "#/tests/support/style-of.ts";

const test = base.extend(showsOnly("../src/sections/FieldDetailsSection.tsx"));

const pixels = async (part: Locator, property: string) =>
  Number.parseFloat(await styleOf(part, property));

function partsOf(page: Page) {
  const section = inSection(page, fieldDetailsSectionId);
  const price = section.getByRole("textbox", { name: fieldNames.price, exact: true });
  const button = (name: string) => section.getByRole("button", { name, exact: true });
  return {
    section,
    price,
    button,
    text: (words: string) => section.getByText(words, { exact: true }),
    flip: async (name: (typeof fieldSettings)[number]) => {
      await button(name).click();
      await price.evaluate((node) => node.scrollIntoView({ block: "center" }));
    },
    press: (name: (typeof clearButtonSettings | typeof contentSettings)[number]) =>
      button(name).click(),
  };
}

describe("the details of a field of the playground", () => {
  test("a field takes a required mark, a label that is no label element, another order, a frame of the app's own and larger texts", async ({
    browser,
    hydrated,
  }) => {
    const component = "Input.Wrapper";
    await focusOn(browser, fieldDetailsSectionId, component);
    const page = playwrightPage(hydrated);
    const { section, price, text, flip } = partsOf(page);
    const priceLabel = section
      .locator("label, div")
      .filter({ hasText: new RegExp(`^${fieldNames.price}\\s*\\*?$`) });
    const asterisk = () => priceLabel.first().textContent();
    const isRequired = () => price.evaluate((node: HTMLInputElement) => node.required);

    expect(await isRequired()).toBe(false);
    expect(await asterisk()).toBe(fieldNames.price);
    await caption(browser, component, "必須にする前：見出しに＊がない。");
    await flip("Require it");
    await expect.poll(isRequired).toBe(true);
    await expect.poll(asterisk).toContain("*");
    await caption(browser, component, "必須にした後：見出しに＊が付いた。");
    await flip("Hide the asterisk");
    await expect.poll(asterisk).not.toContain("*");
    expect(await isRequired()).toBe(true);
    await caption(browser, component, "＊を隠した後：＊は消え、欄は必須のまま。");

    const kind = () => priceLabel.first().evaluate((node) => node.localName);
    expect(await kind()).toBe("label");
    await flip("Name it with a div");
    await expect.poll(kind).toBe("div");
    expect(await price.count()).toBe(1);
    await caption(browser, component, "見出しを div にした後：欄の名前は変わらない。");

    await flip("Show the error");
    const error = text(fieldNames.error);
    const top = async (part: Locator) => (await part.boundingBox())?.y ?? 0;
    expect((await top(error)) > (await top(price))).toBe(true);
    await caption(browser, component, "順番を変える前：エラーは欄の下にある。");
    await flip("Put the messages first");
    await expect.poll(async () => (await top(error)) < (await top(price))).toBe(true);
    await caption(browser, component, "順番を変えた後：エラーは欄の上にある。");

    const frame = section.getByTitle(fieldNames.frame, { exact: true });
    expect(await frame.count()).toBe(0);
    await flip("Frame the field");
    await expect.poll(() => frame.getByRole("textbox").count()).toBe(1);
    expect(await frame.getByText(fieldNames.error, { exact: true }).count()).toBe(0);
    await caption(browser, component, "枠を付けた後：アプリの枠は欄だけを囲む。");

    const texts = [text("Discount"), text("In percent")];
    const sizes = () => Promise.all(texts.map((part) => pixels(part, "font-size")));
    const small = await sizes();
    await section.getByRole("button", { name: "Enlarge the texts", exact: true }).click();
    await expect
      .poll(async () => (await sizes()).map((size, index) => size > small[index]))
      .toEqual([true, true]);
    await text("Discount").evaluate((node) => node.scrollIntoView({ block: "center" }));
    await caption(browser, component, "文字を大きくした後：Discount の見出しと説明が大きい。");
  });

  test("a field takes the corners, the width of its sides, who takes a press on them, its own width and a loader on either side", async ({
    browser,
    hydrated,
  }) => {
    const component = "Input";
    await focusOn(browser, fieldDetailsSectionId, component);
    const { section, price, flip } = partsOf(playwrightPage(hydrated));
    const unit = section.getByTitle(fieldNames.unit, { exact: true });
    const sign = section.locator('[data-position="left"]').first();
    const presses = () =>
      section.getByRole("status", { name: "Presses on the sign", exact: true }).textContent();
    const pressTheSign = async () => {
      const place = await sign.boundingBox();
      if (place === null) throw new Error("the sign is not on the page.");
      await playwrightPage(hydrated).mouse.click(
        place.x + place.width / 2,
        place.y + place.height / 2,
      );
    };
    await price.evaluate((node) => node.scrollIntoView({ block: "center" }));

    expect(await unit.textContent()).toBe("each");
    expect(await section.getByTitle(fieldNames.note, { exact: true }).textContent()).toBe(
      "Discounts end on Monday",
    );
    await caption(browser, component, "変える前：左に記号、右に単位がある。");
    const corner = await pixels(price, "border-top-left-radius");
    await flip("Round it");
    await expect.poll(() => pixels(price, "border-top-left-radius")).toBeGreaterThan(corner);
    await caption(browser, component, "角を丸くした後：角が前より丸い。");

    const sides = [
      () => pixels(sign, "width"),
      () => pixels(unit, "width"),
      () => pixels(price, "padding-left"),
      () => pixels(price, "padding-right"),
    ];
    const widths = () => Promise.all(sides.map((side) => side()));
    const narrow = await widths();
    await flip("Widen both sides");
    await expect
      .poll(async () => (await widths()).map((width, index) => width > narrow[index]))
      .toEqual([true, true, true, true]);
    await caption(browser, component, "左右を広げた後：両側が広がり、文字は内側から始まる。");

    await pressTheSign();
    expect(await presses()).toBe("0");
    expect(await price.evaluate((node) => node === node.ownerDocument.activeElement)).toBe(true);
    await caption(browser, component, "設定を変える前：記号を押すと、欄に入力できる。");
    await flip("Let the sign take the press");
    await expect.poll(() => styleOf(sign, "pointer-events")).toBe("all");
    await pressTheSign();
    await expect.poll(presses).toBe("1");
    await caption(browser, component, "設定を変えた後：押した操作は記号が受け取る。");

    const whole = await pixels(price, "width");
    await flip("Make it ten characters wide");
    await expect.poll(() => pixels(price, "width")).toBeLessThan(whole);
    expect(await price.getAttribute("size")).toBe("10");
    await caption(browser, component, "幅を変えた後：欄は 10 文字分の幅になった。");
    await flip("Make it ten characters wide");

    expect(await sign.textContent()).toBe("¥");
    await flip("Load at the left");
    await expect.poll(() => sign.textContent()).not.toBe("¥");
    expect(await unit.textContent()).toBe("each");
    const oval = await sign.innerHTML();
    await caption(browser, component, "左で読み込み中にした後：記号の代わりに輪が出た。");
    await flip("Load with dots");
    await expect.poll(() => sign.innerHTML()).not.toBe(oval);
    await caption(browser, component, "点に変えた後：輪の代わりに 3 つの点が出た。");
    await flip("Load at the left");
    await expect.poll(() => sign.textContent()).toBe("¥");
    await expect.poll(() => unit.textContent()).not.toBe("each");
    await caption(browser, component, "右に変えた後：読み込み中の印が右に出た。");
  });

  test("an error and a success change the message and the field, and each can be kept off the field", async ({
    browser,
    hydrated,
  }) => {
    const component = "Input.Error and Input.Success";
    await focusOn(browser, fieldDetailsSectionId, component);
    const { price, text, flip } = partsOf(playwrightPage(hydrated));
    const look = async () => [
      await styleOf(price, "outline-color"),
      await styleOf(price, "color"),
      await styleOf(price, "background-color"),
    ];
    const calm = await look();
    const size = (words: string) => pixels(text(words), "font-size");
    await caption(browser, component, "出す前：文はない。");
    for (const [name, words] of [
      ["Show the success", fieldNames.success],
      ["Show the error", fieldNames.error],
    ] as const) {
      await flip(name);
      await expect.poll(() => text(words).isVisible()).toBe(true);
      await expect.poll(look).not.toEqual(calm);
      const small = await size(words);
      await caption(browser, component, `出した後：「${words}」と同じ色が、欄にも付いた。`);
      await flip("Enlarge the message");
      await expect.poll(() => size(words)).toBeGreaterThan(small);
      await flip("Keep the message off the field");
      await expect.poll(look).toEqual(calm);
      await caption(
        browser,
        component,
        `設定を変えた後：「${words}」は大きくなり、欄の色は元に戻った。`,
      );
      await flip("Enlarge the message");
      await flip("Keep the message off the field");
      await flip(name);
      await expect.poll(() => text(words).count()).toBe(0);
    }
  });

  test("a field can keep out of its wrapper's names, and a clear button takes a size, a look and a disabled state", async ({
    browser,
    hydrated,
  }) => {
    const component = "Input.ClearButton";
    await focusOn(browser, fieldDetailsSectionId, component);
    const page = playwrightPage(hydrated);
    const { section, button, press } = partsOf(page);
    const bare = section.getByRole("textbox", { name: fieldNames.bare, exact: true });
    expect(await bare.count()).toBe(1);
    expect(await bare.getAttribute("aria-labelledby")).toBeNull();
    expect(await bare.getAttribute("aria-describedby")).toBeNull();

    const highest = section.getByRole("textbox", { name: "Highest price", exact: true });
    const clear = button(fieldNames.clear);
    await caption(browser, component, "押す前：欄に 1200 が入っている。");
    await press("Turn the clear button off");
    await expect.poll(() => clear.isDisabled()).toBe(true);
    await clear.click({ force: true });
    expect(await highest.inputValue()).toBe("1200");
    await caption(browser, component, "無効にした後：押しても何も消えない。");
    await press("Turn the clear button off");
    await expect.poll(() => clear.isDisabled()).toBe(false);
    const width = () => pixels(clear, "width");
    const small = await width();
    await press("Enlarge the clear button");
    await expect.poll(width).toBeGreaterThan(small);
    await caption(browser, component, "大きくした後：ボタンが前より大きい。");
    const surface = () => styleOf(clear, "background-color");
    await settled(page);
    const surfaceAtRest = await surface();
    expect(surfaceAtRest).not.toBe("rgba(0, 0, 0, 0)");
    await clear.hover();
    await expect.poll(surface).not.toBe(surfaceAtRest);
    await caption(browser, component, "ポインターを重ねた後：背景が濃くなった。");
    await press("Give the clear button no surface");
    await expect.poll(() => clear.getAttribute("data-variant")).toBe("transparent");
    await clear.hover();
    await expect.poll(surface).toBe("rgba(0, 0, 0, 0)");
    await clear.click();
    await expect.poll(() => highest.inputValue()).toBe("");
    await caption(browser, component, "押した後：欄が空になった。");
  });

  test("a wrapper keeps two buttons in one block, and the note of a textarea takes a press or leaves it to the textarea", async ({
    browser,
    hydrated,
  }) => {
    const component = "Input.Wrapper";
    await focusOn(browser, fieldDetailsSectionId, component);
    const page = playwrightPage(hydrated);
    const { section, button, text, press } = partsOf(page);
    const topOf = async (part: Locator) => (await part.boundingBox())?.y;
    const small = button("Small");
    const large = button("Large");
    const inOneBlock = { image: "wrapper-block", parts: [small, large] };
    await small.scrollIntoViewIfNeeded();
    expect(await topOf(large)).toBeGreaterThan((await topOf(small)) ?? 0);
    await caption(browser, component, "1 つにまとめる前：ボタンは縦に並ぶ。", inOneBlock);
    await press("Keep the sizes in one block");
    await expect.poll(async () => (await topOf(large)) === (await topOf(small))).toBe(true);
    await caption(browser, component, "1 つにまとめた後：ボタンは横に並ぶ。", inOneBlock);

    const notes = section.getByRole("textbox", { name: fieldNames.notes, exact: true });
    const isFocused = () => notes.evaluate((node) => node === node.ownerDocument.activeElement);
    const pressTheNote = async () => {
      const box = await text(fieldNames.noteCount).boundingBox();
      if (box === null) throw new Error("The note is not on the page.");
      await page.mouse.click(box.x + box.width / 4, box.y + box.height / 2);
    };
    const pressed = { image: "note-press", parts: [text(fieldNames.noteCount), notes] };
    await pressTheNote();
    await expect.poll(isFocused).toBe(true);
    await caption(
      browser,
      component,
      "設定を変える前：下の文を押すと、複数行の欄に入力できる。",
      pressed,
    );
    await press("Let the note take the press");
    await pressTheNote();
    await expect.poll(isFocused).toBe(false);
    await caption(
      browser,
      component,
      "設定を変えた後：下の文が押した操作を受け取り、欄には入らない。",
      pressed,
    );
  });
});
