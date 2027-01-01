import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator } from "playwright";
import { sendButtonSectionId, sendButtonTexts } from "#/src/sections/send-button-setups.ts";
import type { CaseStill } from "#/tests/support/case-still.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { textOf } from "#/tests/support/text-box.ts";

const component = "SendButton";
const test = base.extend(showsOnly("../src/sections/SendButtonSection.tsx"));

const { label, pending, done, failed, form } = sendButtonTexts;

function opened(browser: Browser, hydrated: Browser) {
  const page = playwrightPage(hydrated);
  const section = inSection(page, sendButtonSectionId);
  const buttons = section.locator("button.osechi-SendButton-root");
  const tell = (text: string, image: string, ...parts: CaseStill["parts"]) =>
    caption(browser, component, text, { image, parts });
  return {
    page,
    section,
    main: buttons.nth(0),
    submit: buttons.nth(1),
    field: section.getByLabel("Message", { exact: true }),
    counted: textOf(section.getByText(/Messages sent/)),
    press: (name: string) => section.getByRole("button", { name, exact: true }).click(),
    tell,
    tellSettled: async (...told: Parameters<typeof tell>) => {
      await settled(page);
      await tell(...told);
    },
  };
}

const shownIn = (button: Locator) => button.locator("[data-shown]").textContent();
const drawnWidth = (button: Locator) =>
  button.evaluate((element) => Number.parseFloat(getComputedStyle(element, "::before").width));
const sizeOf = (button: Locator) =>
  button.evaluate((element) => [
    (element as HTMLElement).offsetWidth,
    (element as HTMLElement).offsetHeight,
  ]);
const hasFocus = (part: Locator) => part.evaluate((element) => element.matches(":focus"));

describe("SendButton in a freshly hydrated page", () => {
  test("a press sends once, the button narrows to its icon and then says that it was sent, and the field keeps the focus", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sendButtonSectionId, component);
    const { section, main, field, counted, press, tell } = opened(browser, hydrated);
    await press("Stay sent");
    await field.fill("hello");
    const [width, height] = await sizeOf(main);
    await tell("送信を押す前：紙飛行機と言葉が並ぶ。", "send", main, field, counted);
    await main.click();
    await expect.poll(() => shownIn(main)).toBe(pending);
    await expect.poll(() => drawnWidth(main)).toBeLessThan(height + 2);
    expect(await sizeOf(main)).toEqual([width, height]);
    expect(await hasFocus(field)).toBe(true);
    await section.getByText(/Messages sent: 1/).waitFor();
    await tell(
      "送信中：ボタンが丸く縮み、紙飛行機が飛ぶ。入力欄のカーソルは残る。",
      "send",
      main,
      field,
      counted,
    );
    await press("Message arrives");
    await expect.poll(() => shownIn(main)).toBe(done);
    await expect.poll(() => drawnWidth(main)).toBeGreaterThan(width - 1);
    await tell("届いた後：幅が戻り、送信したと示す。", "send", main, field, counted);
  });

  test("a lost message stays on the button until Enter sends it again", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sendButtonSectionId, component);
    const { page, section, main, counted, press, tellSettled } = opened(browser, hydrated);
    const lost: CaseStill = { image: "lost", parts: [main, counted] };
    await settled(page);
    await caption(browser, component, "送信する前：まだ何も送っていない。", lost);
    await main.click();
    await expect.poll(() => shownIn(main)).toBe(pending);
    await press("Message is lost");
    await expect.poll(() => shownIn(main)).toBe(failed);
    await section.getByText(/Messages lost: 1/).waitFor();
    await settled(page);
    await caption(browser, component, "届かなかった後：送れなかったと示す。", lost);

    await tellSettled("Enter を押す前：失敗のまま待っている。", "again", main, counted);
    await main.focus();
    await page.keyboard.press("Enter");
    await section.getByText(/Messages sent: 2/).waitFor();
    await press("Message arrives");
    await expect.poll(() => shownIn(main)).toBe(done);
    await expect.poll(() => shownIn(main)).toBe(label);
    await tellSettled(
      "Enter でもう一度送った後：届いて、元の表示に戻った。",
      "again",
      main,
      counted,
    );
  });

  test("in a form it sends the form, and shows the status the app gives", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sendButtonSectionId, component);
    const { page, section, submit, press, tell } = opened(browser, hydrated);
    const field = section.getByLabel("Mail address", { exact: true });
    const counted = textOf(section.getByText(/Forms sent/));
    await submit.scrollIntoViewIfNeeded();
    await field.fill("a@example.com");
    await tell("入力欄で Enter を押す前：フォームの送信ボタン。", "form", submit, counted);
    await page.keyboard.press("Enter");
    await section.getByText(/Forms sent: 1/).waitFor();
    await expect.poll(() => shownIn(submit)).toBe(pending);
    await page.keyboard.press("Enter");
    await section.getByText(/Forms sent: 1/).waitFor();
    await tell("押した後：フォームを一度だけ送り、送信中と示す。", "form", submit, counted);
    await press("Form is refused");
    await expect.poll(() => shownIn(submit)).toBe(failed);
    await submit.click();
    await section.getByText(/Forms sent: 2/).waitFor();
    await press("Form is taken");
    await expect.poll(() => shownIn(submit)).toBe(done);
    expect(await submit.textContent()).toContain(form);
  });

  test("where the user asks for less motion a loader takes the place of the flight", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sendButtonSectionId, component);
    const { main, counted, press, tell } = opened(browser, hydrated);
    await hydrated.emulateMedia({ reducedMotion: "reduce" });
    const [width] = await sizeOf(main);
    await tell("送信する前：動きを減らす設定にした。", "less-motion", main, counted);
    await main.click();
    await expect.poll(() => shownIn(main)).toBe(pending);
    expect(await drawnWidth(main)).toBeGreaterThan(width - 1);
    await main.locator(".osechi-SendButton-spinner:visible").waitFor();
    const loader = main.locator("[data-builtin]");
    expect(await loader.getAttribute("data-builtin")).toBe("oval");
    await tell(
      "送信中：幅は同じで、輪と言葉が出る。紙飛行機は飛ばない。",
      "less-motion",
      main,
      counted,
    );
    await tell("Dots for less motion を入れる前：輪が回る。", "dots", main);
    await press("Dots for less motion");
    await expect.poll(() => loader.getAttribute("data-builtin")).toBe("dots");
    await tell("Dots for less motion を入れた後：点が動く。", "dots", main);
    await press("Message arrives");
    await expect.poll(() => shownIn(main)).toBe(done);
  });

  test("each setting changes the button, and gives it back when it is switched off", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sendButtonSectionId, component);
    const { main, press, tellSettled } = opened(browser, hydrated);
    const styleOf = (property: string) =>
      main.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
    const settings = [
      ["Star for an icon", "icon", "印が星になった。", () => shownIn(main)],
      ["Light look", "light", "淡い背景になった。", () => styleOf("background-color")],
      ["Gradient", "gradient", "背景の色が左から右へ変わる。", () => styleOf("background-image")],
      [
        "Yellow, text by contrast",
        "auto-contrast",
        "黄色の背景で、文字が黒になった。",
        () => styleOf("color"),
      ],
      ["Large", "large", "高さと文字が大きくなった。", () => styleOf("font-size")],
      ["Square", "square", "角が四角になった。", () => styleOf("border-top-left-radius")],
      ["Full width", "full-width", "幅いっぱいに広がった。", () => styleOf("width")],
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
  });
});
