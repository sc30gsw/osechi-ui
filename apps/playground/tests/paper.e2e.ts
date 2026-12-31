import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/PaperSection.tsx"));

const component = "Paper";

describe("Paper in a freshly hydrated page", () => {
  test("the surface gains a shadow, a border and square corners as each is switched on, the link inside keeps its own look, and the keyboard shows a ring on it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "paper", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "paper");
    const lookOf = (id: string) =>
      section.getByTestId(id).evaluate((element) => {
        const { boxShadow, borderTopWidth, borderTopLeftRadius, outlineStyle } =
          getComputedStyle(element);
        return { boxShadow, borderTopWidth, borderTopLeftRadius, outlineStyle };
      });
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();

    await caption(browser, component, "Shadow をオンにする前：面はページに平らに置かれている。");
    const plain = await lookOf("paper-live");
    expect(plain.boxShadow).toBe("none");
    await toggle("Shadow");
    await caption(
      browser,
      component,
      "Shadow をオンにした後：面に影が付いた。中のリンクには付かない。",
    );
    expect((await lookOf("paper-live")).boxShadow).not.toBe("none");
    expect((await lookOf("paper-link")).boxShadow).toBe("none");

    await caption(browser, component, "Border をオンにする前：面のまわりに線がない。");
    expect(plain.borderTopWidth).toBe("0px");
    await toggle("Border");
    await caption(browser, component, "Border をオンにした後：面のまわりに細い線が出た。");
    expect((await lookOf("paper-live")).borderTopWidth).toBe("1px");

    await caption(browser, component, "Square corners をオンにする前：角は丸い。");
    expect(plain.borderTopLeftRadius).not.toBe("0px");
    await toggle("Square corners");
    await caption(
      browser,
      component,
      "Square corners をオンにした後：面の角が四角くなった。中のリンクの角は丸いまま。",
    );
    expect((await lookOf("paper-live")).borderTopLeftRadius).toBe("0px");
    expect((await lookOf("paper-link")).borderTopLeftRadius).toBe(plain.borderTopLeftRadius);

    await caption(browser, component, "フォーカスの前：中のリンクに輪はない。");
    expect((await lookOf("paper-link")).outlineStyle).toBe("none");
    await section.getByRole("button", { name: "Shadow", exact: true }).focus();
    await page.keyboard.press("Shift+Tab");
    await caption(browser, component, "Shift+Tab を押した後：リンクに輪が出た。");
    expect((await lookOf("paper-link")).outlineStyle).toBe("solid");
  });

  test("a Paper that is a link turns grey under the mouse and shrinks while it is pressed, and the Paper around it does neither", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "paper", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "paper");
    const read = async (id: string) => ({
      color: await section
        .getByTestId(id)
        .evaluate((element) => getComputedStyle(element).backgroundColor),
      width: (await sizeOf(section.getByTestId(id))).width,
    });
    const [link, around] = [await read("paper-link"), await read("paper-live")];

    await caption(browser, component, "マウスを乗せる前：リンクは、まわりの面と同じ色。");
    await section.getByTestId("paper-link").hover();
    await caption(browser, component, "マウスを乗せた後：リンクだけが灰色になった。");
    await expect.poll(async () => (await read("paper-link")).color).not.toBe(link.color);

    await page.mouse.down();
    await caption(browser, component, "押したまま：リンクが少し小さくなった。");
    await expect.poll(async () => (await read("paper-link")).width).toBeLessThan(link.width);
    expect(await read("paper-live")).toEqual(around);

    await page.mouse.up();
    await caption(browser, component, "離した後：リンクが元の大きさに戻った。");
    await expect.poll(async () => (await read("paper-link")).width).toBe(link.width);
  });
});
