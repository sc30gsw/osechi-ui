import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import type { CaseStill } from "#/tests/support/case-still.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/AppShellSection.tsx"));

const component = "AppShell";
const sectionId = "app-shell";
const clientScript = "**/assets/**/*.js";
const phone = { width: 390, height: 844 };

type Page = ReturnType<typeof playwrightPage>;

function partsOf(page: Page) {
  const section = inSection(page, sectionId);
  const part = (name: string) => section.locator(`.osechi-AppShell-${name}`);
  const button = (name: string) => section.getByRole("button", { name, exact: true });
  const handle = (name: string) =>
    section.getByRole("separator", { name: `Resize ${name}`, exact: true });
  const styleOf = (target: ReturnType<typeof part>, property: string) =>
    target.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
  return {
    section,
    shell: part("root"),
    header: part("header"),
    navbar: part("navbar"),
    main: part("main"),
    aside: part("aside"),
    footer: part("footer"),
    navbarHandle: handle("navbar"),
    button,
    styleOf,
    press: (name: string) => button(name).evaluate((element) => (element as HTMLElement).click()),
    boxOf: async (target: ReturnType<typeof part>) => {
      const box = await target.boundingBox();
      if (box === null) throw new Error("the part is not on the page");
      return box;
    },
  };
}

describe("AppShell in the playground", () => {
  test("its sections come and go, take the size the user drags them to, and each setting changes them", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component, [], "bottom");
    const page = playwrightPage(hydrated);
    const parts = partsOf(page);
    const { shell, header, navbar, main, aside, footer, navbarHandle } = parts;
    const { button, press, styleOf, boxOf } = parts;
    const widthOf = async (target: typeof navbar) => Math.round((await boxOf(target)).width);
    const tell = async (text: string, image: string, ...framed: CaseStill["parts"]) => {
      await settled(page);
      await caption(browser, component, text, { image, parts: framed });
    };
    const setting = async (
      name: string,
      { off, on, read }: { off: string; on: string; read: () => Promise<unknown> },
      ...framed: CaseStill["parts"]
    ) => {
      await settled(page);
      const before = await read();
      const image = name.toLowerCase().replaceAll(" ", "-").slice(0, 24);
      await tell(`${name} を入れる前：${off}`, image, ...framed);
      await press(name);
      await expect.poll(read).not.toEqual(before);
      await tell(`${name} を入れた後：${on}`, image, ...framed);
      await press(name);
      await expect.poll(read).toEqual(before);
    };

    expect(await widthOf(navbar)).toBe(220);
    await tell(
      "メニューを閉じる前：左にページの一覧がある。",
      "close-the-navbar",
      button("Page list"),
      navbar,
    );
    await press("Page list");
    await expect.poll(() => styleOf(navbar, "visibility")).toBe("hidden");
    await tell(
      "メニューを閉じた後：一覧が左へ消え、内容が広がった。",
      "close-the-navbar",
      button("Page list"),
      main,
    );
    await press("Page list");
    await expect.poll(() => styleOf(navbar, "visibility")).toBe("visible");

    await tell("境目を引く前：一覧の幅は 220px。", "drag-a-handle", navbar);
    const from = await boxOf(navbarHandle);
    const [x, y] = [from.x + from.width / 2, from.y + 80];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y, { steps: 6 });
    await expect.poll(() => widthOf(navbar)).toBe(280);
    await tell("引いている間：一覧が広がり、境目の線と棒に色が付いた。", "drag-a-handle", navbar);
    await page.mouse.up();
    await expect.poll(() => parts.section.locator("output").textContent()).toBe('{"navbar":280}');
    await tell("放した後：一覧は 280px のまま。", "drag-a-handle", navbar);

    await tell("ダブルクリックする前：一覧は 280px。", "double-click", navbar);
    await navbarHandle.dblclick({ position: { x: 3, y: 80 } });
    await expect.poll(() => widthOf(navbar)).toBe(220);
    await tell("ダブルクリックした後：初めの 220px に戻った。", "double-click", navbar);

    await navbarHandle.focus();
    await tell("Shift と右矢印を押す前：一覧は 220px。", "arrow-keys", navbar);
    await page.keyboard.press("Shift+ArrowRight");
    await expect.poll(() => widthOf(navbar)).toBe(270);
    await tell("Shift と右矢印を押した後：一覧は 270px。", "arrow-keys", navbar);
    await navbarHandle.dblclick({ position: { x: 3, y: 80 } });
    await expect.poll(() => widthOf(navbar)).toBe(220);

    await tell("左の端まで引く前：一覧が見える。", "drag-to-collapse", navbar);
    await settled(page);
    const start = await boxOf(navbarHandle);
    await page.mouse.move(start.x + start.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(start.x - 170, y, { steps: 6 });
    await expect.poll(() => styleOf(navbar, "visibility")).toBe("hidden");
    await page.mouse.up();
    await tell("左の端まで引いた後：一覧が閉じた。", "drag-to-collapse", main);
    await press("Page list");
    await press("First sizes");
    await expect.poll(() => widthOf(navbar)).toBe(220);

    await setting(
      "Alt layout",
      {
        off: "見出しの下に一覧がある。",
        on: "一覧と右の欄が、上から下まで届いた。",
        read: async () => Math.round((await boxOf(header)).width),
      },
      header,
      navbar,
      aside,
    );
    await setting(
      "Wide padding",
      {
        off: "内容の周りは 16px。",
        on: "内容の周りが 32px。",
        read: () => styleOf(main, "padding"),
      },
      main,
    );
    await setting(
      "No border",
      {
        off: "区切りの線がある。",
        on: "区切りの線が消えた。",
        read: () => styleOf(navbar, "border-right-width"),
      },
      header,
      navbar,
      aside,
      footer,
    );
    await setting(
      "Line under the header only",
      {
        off: "どの欄にも区切りの線がある。",
        on: "見出しの線だけが残った。",
        read: () => styleOf(navbar, "border-right-width"),
      },
      header,
      navbar,
      aside,
      footer,
    );
    await setting(
      "Only the content",
      {
        off: "見出し、一覧、右の欄、下の欄がある。",
        on: "内容だけになった。",
        read: () => header.count(),
      },
      shell,
    );
    await setting(
      "Hide the header",
      {
        off: "見出しがある。",
        on: "見出しが上へ消えた。",
        read: () => styleOf(header, "visibility"),
      },
      shell,
    );

    await tell("Cover the page を入れる前：枠の中にある。", "cover-the-page", shell);
    await press("Cover the page");
    await expect.poll(() => styleOf(header, "position")).toBe("fixed");
    await page.evaluate(() => window.scrollTo(0, 0));
    await tell("Cover the page を入れた後：ページ全体を使う。", "cover-the-page", header, navbar);
    await setting(
      "Header over the content",
      {
        off: "内容は見出しの下から始まる。",
        on: "内容が見出しの後ろから始まる。",
        read: () => styleOf(main, "padding-top"),
      },
      header,
      main,
    );
    await page.evaluate(() => window.scrollTo(0, 400));
    await expect.poll(async () => Math.round((await boxOf(header)).y)).toBe(0);
    await tell(
      "ページを下へ送った後：内容だけが動き、見出しと一覧は残る。",
      "cover-the-page",
      header,
      navbar,
    );
    await press("Cover the page");
    await expect.poll(() => styleOf(header, "position")).toBe("sticky");
  });

  test("on a phone the navbar covers the content until a page is chosen", async ({
    browser,
    hydrated,
  }) => {
    await browser.setViewport(phone);
    await focusOn(browser, sectionId, component, [], "bottom");
    const page = playwrightPage(hydrated);
    const { navbar, main, navbarHandle, button, styleOf, press } = partsOf(page);
    const burger = button("Pages on a phone");
    await expect.poll(() => styleOf(navbar, "visibility")).toBe("hidden");
    await settled(page);
    await caption(browser, component, "メニューを開く前：内容だけが見える。", {
      image: "phone",
      parts: [burger, main],
    });
    await burger.click();
    await expect.poll(() => styleOf(navbar, "visibility")).toBe("visible");
    await settled(page);
    expect(await navbarHandle.count()).toBe(0);
    await caption(browser, component, "メニューを開いた後：一覧が内容の上に広がった。", {
      image: "phone",
      parts: [burger, navbar],
    });
    await press("Menus");
    await expect.poll(() => styleOf(navbar, "visibility")).toBe("hidden");
    expect(await main.locator("h3").textContent()).toBe("Menus");
    await settled(page);
    await caption(browser, component, "ページを選んだ後：一覧が閉じ、選んだ内容になった。", {
      image: "phone",
      parts: [burger, main],
    });
  });

  test("the server draws the sections in their places, and hydration keeps them", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component, [], "bottom");
    const page = playwrightPage(hydrated);
    const { shell, navbar, main, press, styleOf } = partsOf(page);
    const drawn = { image: "load-the-page-again", parts: [shell] };
    const places = () =>
      shell.evaluate((root) =>
        [...root.children].map((part) => {
          const [box, around] = [part.getBoundingClientRect(), root.getBoundingClientRect()];
          return [box.x - around.x, box.y - around.y, box.width].map(Math.round);
        }),
      );
    await caption(browser, component, "読み込み直す前：それぞれの場所にある。", drawn);
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(clientScript, async (route) => {
      await released;
      await route.continue();
    });
    await page.reload({ waitUntil: "commit" });
    await main.waitFor();
    const isHydrated = () =>
      page.evaluate((mark) => document.documentElement.hasAttribute(mark), hydratedMark);

    expect(await isHydrated()).toBe(false);
    const drawnPlaces = await places();
    expect(drawnPlaces).toHaveLength(5);
    await navbar.evaluate((element) => element.setAttribute("data-drawn", ""));
    release();
    await expect.poll(isHydrated).toBe(true);
    expect(await places()).toEqual(drawnPlaces);
    expect(await navbar.getAttribute("data-drawn")).toBe("");
    await page.unroute(clientScript);
    await press("Page list");
    await expect.poll(() => styleOf(navbar, "visibility")).toBe("hidden");
    await press("Page list");
    await expect.poll(() => styleOf(navbar, "visibility")).toBe("visible");
    await focusOn(browser, sectionId, component, [], "bottom");
    await settled(page);
    await caption(
      browser,
      component,
      "読み込み直した後：サーバーが描いた場所のまま、動かずに使えるようになった。",
      drawn,
    );
  });
});
