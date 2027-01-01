import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/NotificationSection.tsx"));

const component = "Notification";

function lookOf(root: HTMLElement) {
  const line = getComputedStyle(root, "::before");
  const { borderTopLeftRadius, borderTopWidth } = getComputedStyle(root);
  return {
    line: line.display === "none" ? "none" : line.backgroundColor,
    corner: borderTopLeftRadius,
    border: borderTopWidth,
  };
}

describe("Notification in a freshly hydrated page", () => {
  test("each setting changes the message, and its close button takes it off the page by the mouse and by the keyboard", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "notification", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "notification");
    const message = section.getByTestId("notification-live");
    const icon = message.locator(".osechi-Notification-icon");
    const loader = message.getByRole("status", { name: "Loading", exact: true });
    const title = message.getByText("Your tea is on its way", { exact: true });
    const close = message.getByRole("button", { name: "Hide the message", exact: true });
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const flip = (name: string) => button(name).click();
    const look = () => message.evaluate(lookOf);
    const iconLook = () =>
      icon.evaluate((element) => {
        const { backgroundColor, color } = getComputedStyle(element);
        return { backgroundColor, color };
      });
    const plain = await look();

    const closed = { image: "press-the-cross", parts: [button("Closed")] };
    await caption(browser, component, "押す前：お知らせが出ている。", {
      image: "press-the-cross",
      parts: [message, close],
    });
    await close.click();
    expect(await message.count()).toBe(0);
    await caption(browser, component, "×を押した後：アプリがお知らせを消した。", closed);
    await flip("Closed");
    expect(await message.count()).toBe(1);

    await close.focus();
    await caption(browser, component, "キーで×を選んだところ：まだ出ている。", {
      image: "press-enter",
      parts: [message, close],
    });
    await page.keyboard.press("Enter");
    expect(await message.count()).toBe(0);
    await caption(browser, component, "Enter キーを押した後：消えた。", {
      image: "press-enter",
      parts: [button("Closed")],
    });
    await flip("Closed");

    const red = { image: "color", parts: [message] };
    await caption(browser, component, "color を変える前：左の線は青い。", red);
    await flip("Red");
    await caption(browser, component, "color を red にした後：左の線は赤い。", red);
    expect((await look()).line).not.toBe(plain.line);
    await flip("Red");

    const iconed = { image: "icon", parts: [message] };
    await caption(browser, component, "icon がないとき：左に線がある。", iconed);
    await flip("Icon");
    await caption(browser, component, "icon を渡した後：線の場所に、丸い絵が出た。", iconed);
    expect((await look()).line).toBe("none");
    const filled = await iconLook();

    const light = { image: "variant", parts: [icon] };
    await caption(browser, component, "variant が filled：濃い丸に白い絵。", light);
    await flip("Light icon");
    await caption(browser, component, "variant が light：薄い丸に濃い絵。", light);
    const tinted = await iconLook();
    expect(tinted.backgroundColor).not.toBe(filled.backgroundColor);
    expect(tinted.color).not.toBe(filled.color);
    await flip("Light icon");
    await flip("Bare icon");
    await caption(browser, component, "variant が transparent：丸がなく、絵だけ。", light);
    expect((await iconLook()).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    await flip("Bare icon");

    const sending = { image: "loading", parts: [message] };
    await caption(browser, component, "loading の前：絵が出ている。", sending);
    await flip("Loading");
    await caption(browser, component, "loading の後：絵の場所で輪が回る。", sending);
    expect(await loader.count()).toBe(1);
    expect(await icon.count()).toBe(0);
    await flip("Loading");
    await flip("Icon");

    const untitled = { image: "title", parts: [message] };
    await caption(browser, component, "title があるとき：見出しの下に、薄い字の文。", untitled);
    await flip("Title");
    await caption(browser, component, "title がないとき：文だけが、濃い字で出る。", untitled);
    expect(await title.count()).toBe(0);
    await flip("Title");

    const edged = { image: "border", parts: [message] };
    await caption(browser, component, "withBorder の前：縁の線はない。", edged);
    await flip("Border");
    await caption(browser, component, "withBorder の後：縁に 1 ピクセルの線がある。", edged);
    expect((await look()).border).toBe("1px");
    await flip("Border");

    const cornered = { image: "radius", parts: [message] };
    await caption(browser, component, "radius を変える前：角が大きく丸い。", cornered);
    await flip("Small radius");
    await caption(browser, component, "radius を sm にした後：角の丸みが小さい。", cornered);
    expect((await look()).corner).toBe("4px");
    await flip("Small radius");

    const crossless = { image: "no-close-button", parts: [message] };
    await caption(browser, component, "withCloseButton があるとき：右に×がある。", crossless);
    await flip("Close button");
    await caption(browser, component, "withCloseButton が false のとき：×がない。", crossless);
    expect(await close.count()).toBe(0);
    await flip("Close button");
  });
});
