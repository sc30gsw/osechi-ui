import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator, Page } from "playwright";
import { holdConfirmSectionId, holdConfirmTexts } from "#/src/sections/hold-confirm-setups.ts";
import type { CaseStill } from "#/tests/support/case-still.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { textOf } from "#/tests/support/text-box.ts";

const component = "HoldConfirm";
const test = base.extend(showsOnly("../src/sections/HoldConfirmSection.tsx"));

const { label, hint, pending, done, failed } = holdConfirmTexts;

function opened(browser: Browser, hydrated: Browser) {
  const page = playwrightPage(hydrated);
  const section = inSection(page, holdConfirmSectionId);
  const buttons = section.locator("button.osechi-HoldConfirm-root");
  const named = (name: string) => section.getByRole("button", { name, exact: true });
  const tell = (text: string, image: string, ...parts: CaseStill["parts"]) =>
    caption(browser, component, text, { image, parts });
  const tellSettled = async (...told: Parameters<typeof tell>) => {
    await settled(page);
    await tell(...told);
  };
  return {
    page,
    section,
    main: buttons.nth(0),
    bin: buttons.nth(1),
    publish: buttons.nth(2),
    asked: textOf(section.getByText(/The server got/)),
    press: (name: string) => named(name).click(),
    tell,
    tellSettled,
  };
}

const widthOf = (button: Locator) =>
  button.evaluate((element) => (element as HTMLElement).offsetWidth);
const shownIn = (button: Locator) => button.locator("[data-shown]").textContent();
const filledFrom = (button: Locator) =>
  button.evaluate((element) => getComputedStyle(element, "::before").clipPath);
const uncovered = async (button: Locator) =>
  Number.parseFloat(/inset\(\S+ ([\d.]+)%/.exec(await filledFrom(button))?.[1] ?? "0");
const statusOf = (button: Locator) => button.getAttribute("data-status");

async function middleOf(button: Locator) {
  const box = await button.boundingBox();
  if (box === null) throw new Error("The button is not on the page.");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function pressDown(page: Page, button: Locator) {
  await button.hover();
  await page.mouse.down();
  await expect.poll(() => button.getAttribute("data-holding")).toBe("");
}

async function hold(page: Page, button: Locator) {
  await pressDown(page, button);
  await expect.poll(() => button.getAttribute("data-held")).toBe("");
  await page.mouse.up();
}

describe("HoldConfirm in a freshly hydrated page", () => {
  test("a short press only shows how to confirm, and a hold fills the button and runs the action once", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, holdConfirmSectionId, component);
    const { page, section, main, asked, press, tell, tellSettled } = opened(browser, hydrated);
    const shortPress = { image: "short-press", parts: [main, asked] };
    await caption(browser, component, "短く押す前：削除の名前が出ている。", shortPress);
    await main.click();
    await expect.poll(() => shownIn(main)).toBe(hint);
    await settled(page);
    await caption(
      browser,
      component,
      "短く押した後：何も実行せず、長押しするよう案内した。",
      shortPress,
    );
    await section.getByText(/server got 0 requests/).waitFor();
    await expect.poll(() => shownIn(main)).toBe(label);

    await press("Stay done");
    await press("Long hold");
    await tellSettled("押す前：塗りはない。", "hold", main, asked);
    expect(await uncovered(main)).toBe(100);
    await pressDown(page, main);
    await expect.poll(() => uncovered(main)).toBeLessThan(70);
    await tell("押している途中：左から塗りが進む。まだ実行しない。", "hold", main, asked);
    await section.getByText(/server got 0 requests/).waitFor();
    await page.mouse.up();
    await press("Long hold");
    await expect.poll(() => shownIn(main)).toBe(label);
    await hold(page, main);
    await expect.poll(() => shownIn(main)).toBe(pending);
    await section.getByText(/server got 1 requests/).waitFor();
    await tellSettled("最後まで押した後：一度だけ実行し、実行中と示した。", "hold", main, asked);
    await press("Server agrees");
    await expect.poll(() => shownIn(main)).toBe(done);
    await tellSettled("サーバーが受け付けた後：完了と示した。", "hold", main, asked);
  });

  test("a finger that drifts inside the button keeps filling it, and one that leaves it runs nothing", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, holdConfirmSectionId, component);
    const { page, section, main, asked, press, tell, tellSettled } = opened(browser, hydrated);
    await press("Long hold");
    await settled(page);
    await pressDown(page, main);
    await expect.poll(() => uncovered(main)).toBeLessThan(90);
    await tell("押している途中：指はボタンの中央にある。", "drift", main, asked);
    const before = await uncovered(main);
    const { x, y } = await middleOf(main);
    await page.mouse.move(x + 40, y + 4, { steps: 8 });
    await expect.poll(() => uncovered(main)).toBeLessThan(before - 10);
    await tell("指が右へ 40 ピクセルずれた後：塗りは止まらない。", "drift", main, asked);
    await page.mouse.move(x, y + 60, { steps: 8 });
    await expect.poll(() => main.getAttribute("data-holding")).toBeNull();
    await page.mouse.up();
    await section.getByText(/server got 0 requests/).waitFor();
    expect(await shownIn(main)).toBe(label);
    await tellSettled("指がボタンの外へ出た後：塗りが戻り、何も実行しない。", "drift", main, asked);
  });

  test("a done button rests again, a second press and a held key confirm too, and a refusal stays until the next try", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, holdConfirmSectionId, component);
    const { page, section, main, asked, press, tell, tellSettled } = opened(browser, hydrated);
    await tell("一度目を押す前：まだ何も頼んでいない。", "second-press", main, asked);
    await main.click();
    await expect.poll(() => shownIn(main)).toBe(hint);
    await page.waitForTimeout(600);
    await main.click();
    await expect.poll(() => shownIn(main)).toBe(pending);
    await section.getByText(/server got 1 requests/).waitFor();
    await tellSettled(
      "案内を見て、もう一度押した後：長押しできない人も実行できた。",
      "second-press",
      main,
      asked,
    );

    await tell("サーバーが断る前：実行中。", "refused", main, asked);
    await press("Server refuses");
    await expect.poll(() => shownIn(main)).toBe(failed);
    await section.getByText(/refused 1\./).waitFor();
    await tellSettled("サーバーが断った後：失敗と示した。", "refused", main, asked);

    await tell("キーで押す前：失敗のまま待っている。", "keyboard", main, asked);
    await main.focus();
    await page.keyboard.down("Enter");
    await expect.poll(() => shownIn(main)).toBe(pending);
    await page.keyboard.up("Enter");
    await section.getByText(/server got 2 requests/).waitFor();
    await tellSettled("Enter を長押しした後：もう一度実行した。", "keyboard", main, asked);
    await press("Server agrees");
    await expect.poll(() => shownIn(main)).toBe(done);
    await expect.poll(() => statusOf(main)).toBe("idle");
    expect(await shownIn(main)).toBe(label);
    await tellSettled("完了から 2 秒後：元の表示に戻った。", "keyboard", main, asked);

    await hold(page, main);
    await section.getByText(/server got 3 requests/).waitFor();
    await press("Server agrees");
    await main.focus();
    for (let repeat = 0; repeat < 35; repeat += 1) {
      await page.keyboard.down("Enter");
      await page.waitForTimeout(100);
    }
    await page.keyboard.up("Enter");
    expect(await statusOf(main)).toBe("idle");
    expect(await shownIn(main)).toBe(label);
    await section.getByText(/server got 3 requests/).waitFor();
  });

  test("each setting changes the button, and gives it back when it is switched off", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, holdConfirmSectionId, component);
    const { page, section, main, press, tellSettled } = opened(browser, hydrated);
    const styleOf = (property: string, part = "root") =>
      section
        .locator(`.osechi-HoldConfirm-${part}`)
        .first()
        .evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
    const width = async () => `${await widthOf(main)}px`;
    const settings = [
      ["Light look", "light", "淡い背景になった。", () => styleOf("background-color")],
      ["Gradient", "gradient", "背景が赤から橙へ変わる。", () => styleOf("background-image")],
      [
        "Yellow, text by contrast",
        "auto-contrast",
        "黄色の背景で、文字が黒になった。",
        () => styleOf("color"),
      ],
      ["Large", "large", "高さと文字が大きくなった。", () => styleOf("font-size")],
      ["Square", "square", "角が四角になった。", () => styleOf("border-top-left-radius")],
      ["Full width", "full-width", "幅いっぱいに広がった。", width],
      [
        "Parts at both ends",
        "both-ends",
        "両端に分かれ、右にも印が付いた。",
        () => styleOf("justify-content", "inner"),
      ],
      ["Disabled", "disabled", "薄くなり、押せない。", () => styleOf("opacity")],
    ] as const;
    for (const [name, image, on, read] of settings) {
      const before = await read();
      await tellSettled(`${name} を入れる前：元の見た目。`, image, main);
      await press(name);
      await expect.poll(read).not.toEqual(before);
      await tellSettled(`${name} を入れた後：${on}`, image, main);
      await press(name);
      await expect.poll(read).toEqual(before);
    }

    const loader = main.locator(".osechi-HoldConfirm-loader [data-builtin]");
    await hold(page, main);
    await expect.poll(() => statusOf(main)).toBe("pending");
    expect(await loader.getAttribute("data-builtin")).toBe("oval");
    await tellSettled("Dots while it runs を入れる前：輪が回る。", "loader", main);
    await press("Dots while it runs");
    await expect.poll(() => loader.getAttribute("data-builtin")).toBe("dots");
    await tellSettled("入れた後：点が動く。", "loader", main);
  });

  test("without words an icon shows the status, and an app that holds the status decides what shows", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, holdConfirmSectionId, component);
    const { page, section, bin, publish, press, tellSettled } = opened(browser, hydrated);
    await bin.scrollIntoViewIfNeeded();
    const emptied = textOf(section.getByText(/The bin was emptied/));
    await tellSettled("長押しする前：言葉を渡していないボタン。", "icon", bin, emptied);
    const before = await widthOf(bin);
    await hold(page, bin);
    await expect.poll(() => statusOf(bin)).toBe("done");
    await section.getByText(/emptied 1 times/).waitFor();
    expect(await widthOf(bin)).toBe(before);
    await tellSettled("長押しした後：印だけで完了と示し、幅は同じ。", "icon", bin, emptied);

    await press("idle");
    const published = textOf(section.getByText(/requests to publish/));
    await publish.scrollIntoViewIfNeeded();
    await tellSettled("長押しする前：アプリが状態を持つボタン。", "held", publish, published);
    await hold(page, publish);
    await section.getByText(/got 1 requests to publish/).waitFor();
    expect(await statusOf(publish)).toBe("idle");
    await tellSettled(
      "長押しした後：アプリに伝えた。表示はアプリが変えるまで同じ。",
      "held",
      publish,
      published,
    );
    for (const [status, words] of [
      ["pending", "Publishing"],
      ["done", "Published"],
      ["failed", "Not published"],
    ] as const) {
      await press(status);
      await expect.poll(() => shownIn(publish)).toBe(words);
      await tellSettled(
        `アプリが ${status} にした後：その状態の言葉に変わった。`,
        "held",
        publish,
        published,
      );
    }
  });
});
