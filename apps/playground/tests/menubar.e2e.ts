import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { menubarNames } from "#/src/sections/menubar-setups.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { pressKey } from "#/tests/support/press-key.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/MenubarSection.tsx"));

const name = "Menubar";

describe("Menubar in a freshly hydrated page", () => {
  test("a press opens a menu, the pointer goes on to the next, and a press on an item picks it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "menubar", name);
    const page = playwrightPage(hydrated);
    const card = inSection(page, "menubar").getByTestId("menubar-document");
    const named = (menu: string) => card.getByRole("menuitem", { name: menu, exact: true });
    const list = (menu: string) => card.getByTestId(`menubar-list-${menu}`);
    const calls = () => card.getByTestId("menubar-calls").textContent();

    await named(menubarNames.edit).hover();
    await settled(page);
    await caption(browser, name, "押す前：ポインターを乗せても、メニューは開かない。", {
      image: "press-and-go-on",
      parts: [named(menubarNames.file), named(menubarNames.edit)],
    });
    expect(await list(menubarNames.edit).count()).toBe(0);
    await named(menubarNames.file).click();
    await list(menubarNames.file).waitFor();
    await settled(page);
    await caption(browser, name, "File を押した後：File の一覧が開いた。", {
      image: "press-and-go-on",
      parts: [named(menubarNames.file), list(menubarNames.file)],
    });
    await named(menubarNames.edit).hover();
    await list(menubarNames.edit).waitFor();
    await list(menubarNames.file).waitFor({ state: "hidden" });
    await settled(page);
    await caption(browser, name, "Edit へ動かした後：押さなくても Edit の一覧に切り替わった。", {
      image: "press-and-go-on",
      parts: [named(menubarNames.edit), list(menubarNames.edit)],
    });
    await caption(browser, name, "動かす前：Share は無効で、文字が薄い。", {
      image: "disabled",
      parts: [named("Share"), list(menubarNames.edit)],
    });
    await named("Share").hover({ force: true });
    await settled(page);
    await caption(browser, name, "無効な Share へ動かした後：開かず、Edit の一覧のまま。", {
      image: "disabled",
      parts: [named("Share"), list(menubarNames.edit)],
    });
    expect(await list("Share").count()).toBe(0);
    await list(menubarNames.edit)
      .getByRole("menuitem", { name: menubarNames.lastOfEdit, exact: true })
      .click();
    await list(menubarNames.edit).waitFor({ state: "hidden" });
    await caption(browser, name, "Redo を押した後：Redo が選ばれ、一覧が閉じた。", {
      image: "press-and-go-on",
      parts: [named(menubarNames.edit), card.getByTestId("menubar-picked")],
    });
    expect(await card.getByTestId("menubar-picked").textContent()).toBe(menubarNames.lastOfEdit);
    expect(await calls()).toBe("0 1 null");
  });

  test("the keys go from menu to menu, into a menu and back to its target", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "menubar", name);
    const page = playwrightPage(hydrated);
    const card = inSection(page, "menubar").getByTestId("menubar-document");
    const named = (menu: string) => card.getByRole("menuitem", { name: menu, exact: true });
    const list = (menu: string) => card.getByTestId(`menubar-list-${menu}`);
    const focused = () => page.evaluate(() => document.activeElement?.textContent ?? "");
    const focuses = (text: string) => expect.poll(focused).toBe(text);

    await named(menubarNames.file).focus();
    await pressKey(page, "ArrowRight");
    await focuses(menubarNames.edit);
    await caption(browser, name, "右矢印を押した後：File から Edit へ移った。", {
      image: "keys",
      parts: [named(menubarNames.edit)],
    });
    await pressKey(page, "ArrowRight");
    await focuses(menubarNames.view);
    await caption(browser, name, "もう一度押した後：無効な Share を飛ばし、View へ移った。", {
      image: "keys",
      parts: [named("Share"), named(menubarNames.view)],
    });
    await pressKey(page, "ArrowRight");
    await focuses(menubarNames.file);
    await pressKey(page, "ArrowDown");
    await focuses(menubarNames.firstOfFile);
    await settled(page);
    await caption(browser, name, "下矢印を押した後：File が開き、最初の項目 New に移った。", {
      image: "keys-in-a-menu",
      parts: [
        named(menubarNames.file),
        list(menubarNames.file).getByRole("menuitem", {
          name: menubarNames.firstOfFile,
          exact: true,
        }),
      ],
    });
    await pressKey(page, "ArrowRight");
    await focuses("Undo");
    await settled(page);
    await caption(browser, name, "項目の上で右矢印を押した後：隣の Edit の最初の項目に移った。", {
      image: "keys-in-a-menu",
      parts: [
        named(menubarNames.edit),
        list(menubarNames.edit).getByRole("menuitem", {
          name: "Undo",
          exact: true,
        }),
      ],
    });
    await pressKey(page, "Escape");
    await focuses(menubarNames.edit);
    await list(menubarNames.edit).waitFor({ state: "hidden" });
    await caption(browser, name, "Escape を押した後：一覧が閉じ、Edit に戻った。", {
      image: "keys-in-a-menu",
      parts: [named(menubarNames.edit)],
    });
    await caption(browser, name, "打つ前：Edit にいる。", {
      image: "letters",
      parts: [named(menubarNames.edit)],
    });
    await page.keyboard.type("v");
    await focuses(menubarNames.view);
    await caption(browser, name, "v と打った後：View へ移った。", {
      image: "letters",
      parts: [named(menubarNames.view)],
    });

    await card.getByRole("button", { name: "Ends stop", exact: true }).click();
    await named(menubarNames.view).focus();
    await caption(browser, name, "押す前：Ends stop はオンで、最後の View にいる。", {
      image: "loop",
      parts: [named(menubarNames.view)],
    });
    await pressKey(page, "ArrowRight");
    await focuses(menubarNames.view);
    await caption(
      browser,
      name,
      "Ends stop をオンにした後：最後の View で右矢印を押しても動かない。",
      { image: "loop", parts: [named(menubarNames.view)] },
    );
  });

  test("the position places every menu, and with the hover trigger the pointer alone opens one", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "menubar", name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "menubar");
    const card = section.getByTestId("menubar-document");
    const file = card.getByRole("menuitem", { name: menubarNames.file, exact: true });
    const list = section.getByTestId(`menubar-list-${menubarNames.file}`);
    await file.click();
    await list.waitFor();
    await settled(page);
    await caption(browser, name, "Above がオフ：一覧は下に開く。", {
      image: "position",
      parts: [file, list],
    });
    expect(await list.getAttribute("data-position")).toBe("bottom-start");
    await pressKey(page, "Escape");
    await list.waitFor({ state: "hidden" });
    await card.getByRole("button", { name: "Above", exact: true }).click();
    await file.click();
    await list.waitFor();
    await settled(page);
    await caption(browser, name, "Above がオン：一覧は上に開く。", {
      image: "position",
      parts: [file, list],
    });
    expect(await list.getAttribute("data-position")).toBe("top-start");
    await pressKey(page, "Escape");
    await list.waitFor({ state: "hidden" });

    await card.getByRole("button", { name: "Escape keeps it open", exact: true }).click();
    await card.getByRole("button", { name: "Focus moves in", exact: true }).click();
    await caption(browser, name, "押す前：Focus moves in はオンで、一覧は閉じている。", {
      image: "focus-moves-in",
      parts: [file],
    });
    await file.click();
    const firstItem = list.getByRole("menuitem", { name: menubarNames.firstOfFile, exact: true });
    await expect
      .poll(() => list.evaluate((element) => element.contains(document.activeElement)))
      .toBe(true);
    await pressKey(page, "ArrowDown");
    await expect
      .poll(() => firstItem.evaluate((element) => element === document.activeElement))
      .toBe(true);
    await settled(page);
    await caption(
      browser,
      name,
      "Focus moves in がオン：押して開くと一覧の中に入り、下矢印で最初の項目に移る。",
      {
        image: "focus-moves-in",
        parts: [file, firstItem],
      },
    );
    await caption(browser, name, "押す前：Escape keeps it open はオンで、一覧は開いている。", {
      image: "escape-stays",
      parts: [file, list],
    });
    await pressKey(page, "Escape");
    await settled(page);
    await caption(browser, name, "Escape keeps it open がオン：Escape を押しても、開いたまま。", {
      image: "escape-stays",
      parts: [file, list],
    });
    expect(await list.isVisible()).toBe(true);
    await pressKey(page, "Tab");
    await list.waitFor({ state: "hidden" });

    const day = section.getByRole("menuitem", { name: "Day", exact: true });
    const days = section.getByTestId("menubar-list-Day");
    await caption(browser, name, "乗せる前：一覧は閉じている。", {
      image: "hover",
      parts: [day],
    });
    await day.hover();
    await days.waitFor();
    await settled(page);
    await caption(browser, name, "乗せた後：押さなくても Day の一覧が開いた。", {
      image: "hover",
      parts: [day, days],
    });
    const month = section.getByRole("menuitem", { name: "Month", exact: true });
    await caption(browser, name, "動かす前：Month は無効で、文字が薄い。", {
      image: "disabled-menu",
      parts: [month],
    });
    await month.hover({ force: true });
    await settled(page);
    await caption(browser, name, "無効な Month へ動かした後：Month の一覧は開かない。", {
      image: "disabled-menu",
      parts: [month],
    });
    expect(await month.getAttribute("aria-expanded")).toBe("false");
    expect(await month.getAttribute("aria-disabled")).toBe("true");
    await section.getByRole("heading", { name, exact: true }).hover();
    await days.waitFor({ state: "hidden" });
  });

  test("the server's HTML is a horizontal menubar, and createMenubar drives it from outside", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const html = await (await page.request.get(page.url())).text();
    expect(html).toMatch(/<div(?=[^>]*role="menubar")[^>]*aria-orientation="horizontal"[^>]*>/);

    await focusOn(browser, "menubar", name);
    const card = inSection(page, "menubar").getByTestId("menubar-driven");
    const list = card.getByTestId("menubar-list-Colour");
    const show = card.getByRole("button", { name: "Show the last colour", exact: true });
    await show.evaluate((node) => node.scrollIntoView({ block: "center" }));
    await caption(browser, name, "押す前：メニューは閉じている。", {
      image: "create-menubar",
      parts: [show, card.getByTestId("menubar-open")],
    });
    await show.click();
    await list.waitFor();
    await settled(page);
    const last = list.getByRole("menuitem", { name: "Colour two", exact: true });
    await expect
      .poll(() => last.evaluate((element) => element === document.activeElement))
      .toBe(true);
    await caption(
      browser,
      name,
      "ボタンを押した後：createMenubar が Colour を開き、最後の項目に移った。",
      { image: "create-menubar", parts: [show, last, card.getByTestId("menubar-open")] },
    );
    expect(await card.getByTestId("menubar-open").textContent()).toBe("1");
    await pressKey(page, "Escape");
    await list.waitFor({ state: "hidden" });
    await card.getByRole("button", { name: "Go to the first menu", exact: true }).click();
    const first = card.getByRole("menuitem", { name: "Shape", exact: true });
    expect(await first.evaluate((element) => element === document.activeElement)).toBe(true);
    expect(await card.getByTestId("menubar-active").textContent()).toBe("0");
  });
});
