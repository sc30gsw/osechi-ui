import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DialogSection.tsx"));

const component = "Dialog";

function placeOf(root: HTMLElement) {
  const { top, left, bottom, right, width } = root.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  return {
    top: Math.round(top),
    left: Math.round(left),
    bottom: Math.round(clientHeight - bottom),
    right: Math.round(clientWidth - right),
    width: Math.round(width),
  };
}

describe("Dialog in a freshly hydrated page", () => {
  test("the app opens it in the corner over the page, which stays in use, and its close button asks the app to close it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "dialog", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "dialog");
    const dialog = inSection(page, "dialog-portal").getByTestId("dialog-letters");
    const close = dialog.getByRole("button", { name: "Close the letter", exact: true });
    const field = dialog.getByRole("textbox", { name: "Your address", exact: true });
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const flip = (name: string) => button(name).click();
    const open = async () => {
      await flip("Letters");
      await expect.poll(() => dialog.count()).toBe(1);
      await settled(page);
    };
    const look = () =>
      dialog.evaluate((root) => {
        const { borderTopWidth, borderTopLeftRadius, boxShadow } = getComputedStyle(root);
        return { border: borderTopWidth, corner: borderTopLeftRadius, shadow: boxShadow };
      });

    await caption(browser, component, "押す前：右下には何もない。", {
      image: "open",
      parts: [button("Letters")],
    });
    expect(await dialog.count()).toBe(0);
    await open();
    await caption(browser, component, "Letters を押した後：右下に小さな窓が出た。", {
      image: "open",
      parts: [button("Letters"), dialog],
    });
    expect(await dialog.evaluate(placeOf)).toMatchObject({ bottom: 30, right: 30, width: 340 });

    const typed = { image: "page-stays-in-use", parts: [dialog, button("Narrow")] };
    await caption(browser, component, "開いたまま：後ろのページは暗くならない。", typed);
    await field.fill("tea@example.com");
    await page.keyboard.press("Escape");
    await flip("Narrow");
    expect(await dialog.count()).toBe(1);
    await caption(
      browser,
      component,
      "文字を入れ、Escape キーを押し、後ろのボタンも押した後：窓は閉じず、幅だけが変わった。",
      typed,
    );
    expect(await dialog.evaluate(placeOf)).toMatchObject({ right: 30, width: 260 });
    await flip("Narrow");

    const moved = { image: "position", parts: [dialog] };
    await caption(browser, component, "position を変える前：窓は右下にある。", moved);
    await flip("Bottom left");
    await caption(browser, component, "position を変えた後：窓は左下にある。", moved);
    expect(await dialog.evaluate(placeOf)).toMatchObject({ bottom: 20, left: 20 });
    await flip("Bottom left");

    const flat = { image: "border-and-shadow", parts: [dialog] };
    await caption(browser, component, "初めの見た目：縁の線と影がある。", flat);
    await flip("No border or shadow");
    await caption(browser, component, "withBorder が false、shadow が none：どちらもない。", flat);
    expect(await look()).toMatchObject({ border: "0px", shadow: "none" });
    await flip("No border or shadow");

    const cornered = { image: "radius", parts: [dialog] };
    await caption(browser, component, "radius を変える前：角が大きく丸い。", cornered);
    await flip("Small radius");
    await caption(browser, component, "radius を sm にした後：角の丸みが小さい。", cornered);
    expect((await look()).corner).toBe("4px");
    await flip("Small radius");

    const crossless = { image: "close-button", parts: [dialog] };
    await caption(browser, component, "withCloseButton があるとき：右上に×がある。", crossless);
    await flip("Close button");
    await caption(browser, component, "withCloseButton がないとき：×がない。", crossless);
    expect(await close.count()).toBe(0);
    await flip("Close button");

    await caption(browser, component, "×を押す前：窓が出ている。", {
      image: "press-the-cross",
      parts: [dialog, close],
    });
    await close.click();
    await expect.poll(() => dialog.count()).toBe(0);
    await caption(browser, component, "×を押した後：アプリが窓を閉じた。", {
      image: "press-the-cross",
      parts: [button("Letters")],
    });

    await flip("Keep in the document");
    await expect.poll(() => dialog.count()).toBe(1);
    expect(await dialog.isVisible()).toBe(false);
    await flip("Keep in the document");

    await flip("Slide up slowly");
    await flip("Letters");
    await expect
      .poll(() => dialog.evaluate((root) => getComputedStyle(root).transitionDuration))
      .toContain("0.6s");
    await settled(page);
    await caption(browser, component, "transitionProps を変えた後：下からゆっくり出た。");
  });
});
