import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator, Page } from "playwright";
import { slideConfirmSectionId, slideConfirmTexts } from "#/src/sections/slide-confirm-setups.ts";
import type { CaseStill } from "#/tests/support/case-still.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { textOf } from "#/tests/support/text-box.ts";

const component = "SlideConfirm";
const test = base.extend(showsOnly("../src/sections/SlideConfirmSection.tsx"));

const { label, hint, pending, done, failed } = slideConfirmTexts;

function opened(browser: Browser, hydrated: Browser) {
  const page = playwrightPage(hydrated);
  const section = inSection(page, slideConfirmSectionId);
  const buttons = section.locator("button.osechi-SlideConfirm-root");
  const tell = (text: string, image: string, ...parts: CaseStill["parts"]) =>
    caption(browser, component, text, { image, parts });
  return {
    page,
    section,
    main: buttons.nth(0),
    door: buttons.nth(1),
    publish: buttons.nth(2),
    asked: textOf(section.getByText(/Payments sent/)),
    press: (name: string) => section.getByRole("button", { name, exact: true }).click(),
    tell,
    tellSettled: async (...told: Parameters<typeof tell>) => {
      await settled(page);
      await tell(...told);
    },
  };
}

const handleOf = (button: Locator) => button.locator(".osechi-SlideConfirm-handle");
const shownIn = (button: Locator) => button.locator("[data-shown]").textContent();
const statusOf = (button: Locator) => button.getAttribute("data-status");
const placeOf = (button: Locator) =>
  button
    .locator(".osechi-SlideConfirm-track")
    .evaluate((track) =>
      Number(getComputedStyle(track).getPropertyValue("--slide-confirm-progress")),
    );

async function slideTo(page: Page, button: Locator, part: number) {
  await button.scrollIntoViewIfNeeded();
  await settled(page);
  const handle = await handleOf(button).boundingBox();
  const way = await button
    .locator(".osechi-SlideConfirm-rail")
    .evaluate((rail) => (rail as HTMLElement).offsetWidth);
  if (handle === null) throw new Error("the handle is not on the screen.");
  const x = handle.x + handle.width / 2;
  const y = handle.y + handle.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + way * part, y, { steps: 12 });
  await expect.poll(() => placeOf(button)).toBeCloseTo(part, 1);
}

async function slideToTheEnd(page: Page, button: Locator) {
  await slideTo(page, button, 1);
  await page.mouse.up();
}

describe("SlideConfirm in a freshly hydrated page", () => {
  test("a handle let go on the way goes back, and a slide to the end runs the action once", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, slideConfirmSectionId, component);
    const { page, section, main, asked, press, tell, tellSettled } = opened(browser, hydrated);
    const handle = handleOf(main);
    const letGoEarly = { image: "let-go-early", parts: [handle, asked] };
    await caption(browser, component, "スライドする前：つまみは左端にある。", letGoEarly);
    await slideTo(page, main, 0.6);
    await caption(browser, component, "途中までスライド：つまみが指に付いてくる。", letGoEarly);
    await page.mouse.up();
    await expect.poll(() => placeOf(main)).toBe(0);
    await section.getByText(/Payments sent: 0/).waitFor();
    expect(await shownIn(main)).toBe(label);
    await settled(page);
    await caption(browser, component, "途中で離した後：元に戻り、何も実行しない。", letGoEarly);

    await press("Stay done");
    await tellSettled("スライドする前：まだ何も頼んでいない。", "slide", handle, asked);
    await slideTo(page, main, 1);
    await section.getByText(/Payments sent: 0/).waitFor();
    await tell("端までスライド：離すまでは実行しない。", "slide", handle, asked);
    await page.mouse.up();
    await expect.poll(() => shownIn(main)).toBe(pending);
    await section.getByText(/Payments sent: 1/).waitFor();
    await tellSettled("端で離した後：一度だけ実行し、実行中と示した。", "slide", handle, asked);
    await press("Bank agrees");
    await expect.poll(() => shownIn(main)).toBe(done);
    await tellSettled("銀行が受け付けた後：帯が緑になり、完了と示した。", "slide", handle, asked);
  });

  test("Escape gives a slide up, two presses and the keyboard confirm too, and a refusal stays until the next try", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, slideConfirmSectionId, component);
    const { page, section, main, asked, press, tell, tellSettled } = opened(browser, hydrated);
    const handle = handleOf(main);
    await slideTo(page, main, 1);
    await tell("端までスライドした：まだ離していない。", "escape", handle, asked);
    await page.keyboard.press("Escape");
    await expect.poll(() => placeOf(main)).toBe(0);
    await page.mouse.up();
    await section.getByText(/Payments sent: 0/).waitFor();
    expect(await shownIn(main)).toBe(label);
    await tellSettled("Escape を押した後：元に戻り、何も実行しない。", "escape", handle, asked);

    await tell("押す前：スライドの案内が出ている。", "second-press", main, asked);
    await main.click();
    await expect.poll(() => shownIn(main)).toBe(hint);
    await section.getByText(/Payments sent: 0/).waitFor();
    await tellSettled("一度押した後：もう一度押すよう案内した。", "second-press", main, asked);
    await page.waitForTimeout(600);
    await main.click();
    await expect.poll(() => shownIn(main)).toBe(pending);
    await section.getByText(/Payments sent: 1/).waitFor();
    await tellSettled(
      "もう一度押した後：スライドできない人も実行できた。",
      "second-press",
      main,
      asked,
    );

    await tell("銀行が断る前：実行中。", "refused", main, asked);
    await press("Bank refuses");
    await expect.poll(() => shownIn(main)).toBe(failed);
    await section.getByText(/Payments refused: 1/).waitFor();
    await tellSettled("銀行が断った後：赤いつまみが戻り、失敗と示した。", "refused", main, asked);

    await tell("キーで押す前：失敗のまま待っている。", "keyboard", main, asked);
    await main.focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => shownIn(main)).toBe(hint);
    await tellSettled("Enter を一度押した後：案内が出た。", "keyboard", main, asked);
    await page.waitForTimeout(600);
    await page.keyboard.press("Enter");
    await expect.poll(() => shownIn(main)).toBe(pending);
    await section.getByText(/Payments sent: 2/).waitFor();
    await tellSettled("Enter をもう一度押した後：実行した。", "keyboard", main, asked);
    await press("Bank agrees");
    await expect.poll(() => shownIn(main)).toBe(done);
    await expect.poll(() => statusOf(main)).toBe("idle");
    expect(await shownIn(main)).toBe(label);
    await tellSettled("完了から 2 秒後：元の表示に戻った。", "keyboard", main, asked);

    await slideTo(page, main, 0.5);
    const box = await main.boundingBox();
    if (box === null) throw new Error("the button is not on the screen.");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 30);
    await page.mouse.up();
    await expect.poll(() => placeOf(main)).toBe(0);
    await main.focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => shownIn(main)).toBe(hint);

    await slideToTheEnd(page, main);
    await section.getByText(/Payments sent: 3/).waitFor();
    await press("Bank agrees");
    await main.focus();
    for (let repeat = 0; repeat < 35; repeat += 1) {
      await page.keyboard.down("Enter");
      await page.waitForTimeout(100);
    }
    await page.keyboard.up("Enter");
    expect(await statusOf(main)).toBe("idle");
    expect(await shownIn(main)).toBe(label);
    await section.getByText(/Payments sent: 3/).waitFor();
  });

  test("each setting changes the button, and gives it back when it is switched off", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, slideConfirmSectionId, component);
    const { page, section, main, asked, press, tellSettled } = opened(browser, hydrated);
    const styleOf = (property: string) =>
      main.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
    const width = () => main.evaluate((element) => `${(element as HTMLElement).offsetWidth}px`);
    const settings = [
      [
        "Icon of the app",
        "own-icon",
        "つまみの矢印が ¥ になった。",
        async () => (await handleOf(main).textContent()) ?? "",
      ],
      [
        "Yellow, text by contrast",
        "auto-contrast",
        "黄色の背景で、文字が黒になった。",
        () => styleOf("color"),
      ],
      ["Large", "large", "高さと文字とつまみが大きくなった。", () => styleOf("font-size")],
      ["Square", "square", "角が四角になった。", () => styleOf("border-top-left-radius")],
      ["Full width", "full-width", "幅いっぱいに広がった。", width],
      ["Disabled", "disabled", "薄くなり、動かせない。", () => styleOf("opacity")],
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

    await slideTo(page, main, 0.6);
    await page.mouse.up();
    await section.getByText(/Payments sent: 0/).waitFor();
    await tellSettled("Ends at the half を入れる前：6 割で離すと戻る。", "threshold", main, asked);
    await press("Ends at the half");
    await slideTo(page, main, 0.6);
    await page.mouse.up();
    await section.getByText(/Payments sent: 1/).waitFor();
    await tellSettled("入れた後：6 割で離すと実行した。", "threshold", main, asked);
  });

  test("without words the handle shows the status, and an app that holds the status decides what shows", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, slideConfirmSectionId, component);
    const { page, section, door, publish, press, tellSettled } = opened(browser, hydrated);
    await door.scrollIntoViewIfNeeded();
    const unlocked = textOf(section.getByText(/Times unlocked/));
    await tellSettled("スライドする前：言葉を渡していないボタン。", "icon", door, unlocked);
    await slideToTheEnd(page, door);
    await expect.poll(() => statusOf(door)).toBe("done");
    await section.getByText(/Times unlocked: 1/).waitFor();
    expect(await placeOf(door)).toBe(1);
    await tellSettled("端で離した後：緑の帯と印だけで完了と示した。", "icon", door, unlocked);

    const published = textOf(section.getByText(/Requests to publish/));
    await publish.scrollIntoViewIfNeeded();
    await tellSettled("スライドする前：アプリが状態を持つボタン。", "held", publish, published);
    await slideToTheEnd(page, publish);
    await section.getByText(/Requests to publish: 1/).waitFor();
    expect(await statusOf(publish)).toBe("idle");
    await tellSettled(
      "端で離した後：アプリに伝えた。表示はアプリが変えるまで同じ。",
      "held",
      publish,
      published,
    );
    for (const [status, words, place] of [
      ["pending", "Publishing", 1],
      ["done", "Published", 1],
      ["failed", "Not published", 0],
    ] as const) {
      await press(status);
      await expect.poll(() => shownIn(publish)).toBe(words);
      expect(await placeOf(publish)).toBe(place);
      await tellSettled(
        `アプリが ${status} にした後：その状態の表示に変わった。`,
        "held",
        publish,
        published,
      );
    }
  });
});
