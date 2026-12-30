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
import { textOf } from "#/tests/support/text-box.ts";

const test = base.extend(showsOnly("../src/sections/TableOfContentsSection.tsx"));

const component = "TableOfContents";
const sectionId = "table-of-contents";
const clientScript = "**/assets/**/*.js";
const everyHeading = ["Sushi rice", "Wash the rice", "How often", "Season the rice"];

describe("TableOfContents in the playground", () => {
  test("the list follows the page, a press goes to its heading, and each setting changes the list", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const list = section.locator(".osechi-TableOfContents-root");
    const controls = list.locator(".osechi-TableOfContents-control");
    const active = list.locator("[aria-current=location]");
    const heading = (name: string) => section.getByRole("heading", { name, exact: true });
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const styleOf = (target: typeof list, property: string, pseudo?: string) =>
      target.evaluate(
        (element, read) => getComputedStyle(element, read.pseudo).getPropertyValue(read.property),
        { property, pseudo },
      );
    const goTo = async (name: string) => {
      await list.getByText(name, { exact: true }).click();
      await expect.poll(() => active.textContent()).toBe(name);
    };
    const tell = async (text: string, image: string, ...parts: CaseStill["parts"]) => {
      await settled(page);
      await caption(browser, component, text, { image, parts });
    };
    const setting = async (
      name: string,
      { off, on, read }: { off: string; on: string; read: () => Promise<unknown> },
    ) => {
      await settled(page);
      const before = await read();
      const image = name.toLowerCase().replaceAll(" ", "-");
      await tell(`${name} を入れる前：${off}`, image, list);
      await button(name).evaluate((element) => (element as HTMLElement).click());
      await expect.poll(read).not.toEqual(before);
      await tell(`${name} を入れた後：${on}`, image, list);
      return async () => {
        await button(name).evaluate((element) => (element as HTMLElement).click());
        await expect.poll(read).toEqual(before);
      };
    };

    expect(await controls.allTextContents()).toEqual(everyHeading);
    await heading("Sushi rice").evaluate((element) => element.scrollIntoView());
    await expect.poll(() => active.textContent()).toBe("Sushi rice");
    await tell(
      "押す前：ページは Sushi rice にあり、印もそこに付いている。",
      "press-a-heading",
      list,
      textOf(heading("Sushi rice")),
      textOf(heading("How often")),
    );
    await goTo("How often");
    const { y } = (await heading("How often").boundingBox()) ?? { y: -1 };
    expect(Math.round(y)).toBe(96);
    await tell(
      "How often を押した後：ページがその見出しへ移り、印も移った。",
      "press-a-heading",
      list,
      textOf(heading("How often")),
    );
    await tell(
      "戻す前：印は How often に付いている。",
      "scroll-back",
      list,
      textOf(heading("How often")),
    );
    await heading("Wash the rice").evaluate((element) => element.scrollIntoView());
    await expect.poll(() => active.textContent()).toBe("Wash the rice");
    await tell(
      "Wash the rice まで戻した後：印も付いてきた。",
      "scroll-back",
      list,
      textOf(heading("Wash the rice")),
    );
    await list.getByRole("button", { name: "Season the rice", exact: true }).focus();
    await tell(
      "Enter を押す前：Season the rice にフォーカスがある。",
      "enter-on-a-heading",
      list,
      textOf(heading("Wash the rice")),
    );
    await page.keyboard.press("Enter");
    await expect.poll(() => active.textContent()).toBe("Season the rice");
    await tell(
      "Enter を押した後：ページが Season the rice へ移り、印も移った。",
      "enter-on-a-heading",
      list,
      textOf(heading("Season the rice")),
    );

    const withGuideline = await setting("No guideline", {
      off: "目次に沿って線がある。",
      on: "線が消え、今いる項目の棒だけが残った。",
      read: () => styleOf(list, "background-image"),
    });
    await withGuideline();

    const notRed = await setting("Red", {
      off: "今いる項目の棒は、テーマの色。",
      on: "今いる項目の棒が赤になった。",
      read: () => styleOf(active, "background-color", "::before"),
    });
    await notRed();

    const notPlain = await setting("Plain", {
      off: "今いる項目に印がある。",
      on: "どの項目も同じ見た目になった。",
      read: () => styleOf(active, "background-color"),
    });
    await notPlain();

    const notLight = await setting("Light", {
      off: "今いる項目は灰色で、棒が付く。",
      on: "今いる項目に、淡い色が付いた。",
      read: () => styleOf(active, "background-color"),
    });
    await notLight();

    await setting("Filled", {
      off: "今いる項目は灰色で、棒が付く。",
      on: "今いる項目が、濃い色で塗られた。",
      read: () => styleOf(active, "background-color"),
    });
    await setting("White text", {
      off: "文字の色は、背景に合わせて決まる。",
      on: "文字が、どの背景でも白になった。この青では見た目は同じ。",
      read: () => styleOf(active, "color"),
    });
    await setting("Square", {
      off: "角は丸い。",
      on: "角が四角になった。",
      read: () => styleOf(active, "border-top-left-radius"),
    });

    const often = controls.nth(2);
    await setting("Large", {
      off: "文字は 14px。",
      on: "文字が 20px になり、下の段がさらに内側へ入った。",
      read: async () => [
        await styleOf(often, "font-size"),
        await styleOf(often, "padding-inline-start"),
      ],
    });
    expect(await styleOf(often, "font-size")).toBe("20px");
    await setting("Wide steps", {
      off: "How often は、Wash the rice より 18px 内側にある。",
      on: "How often が、Wash the rice より 40px 内側になった。",
      read: () => styleOf(often, "padding-inline-start"),
    });
    await setting("Fewer steps", {
      off: "How often は内側にある。",
      on: "3 つの段が、同じ位置から始まった。",
      read: () => styleOf(often, "padding-inline-start"),
    });
    expect(await styleOf(often, "padding-inline-start")).toBe("18px");

    await setting("Own text", {
      off: "項目はボタンで、見出しの文字を出す。",
      on: "項目がリンクになり、今いる項目に now と付いた。",
      read: () => active.textContent(),
    });
    expect(
      await controls.evaluateAll((all) => all.map((each) => each.getAttribute("href"))),
    ).toEqual(["#toc-rice", "#toc-wash", "#toc-often", "#toc-season"]);

    await button("Serving").evaluate((element) => (element as HTMLElement).click());
    await heading("Serve the rice").waitFor({ state: "attached" });
    expect(await controls.count()).toBe(4);
    await tell(
      "Read again を押す前：足した Serve the rice は、目次にまだない。",
      "read-again",
      list,
    );
    await button("Read again").evaluate((element) => (element as HTMLElement).click());
    await expect.poll(() => controls.count()).toBe(5);
    await tell("Read again を押した後：Serve the rice が目次に増えた。", "read-again", list);
  });

  test("the server draws the list, and hydration keeps its elements and the focus on one of them", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    const drawn = {
      image: "load-the-page-again",
      parts: [inSection(page, sectionId).locator(".osechi-TableOfContents-root")],
    };
    await caption(browser, component, "読み込み直す前：目次に 4 つの項目がある。", drawn);
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(clientScript, async (route) => {
      await released;
      await route.continue();
    });
    await page.reload({ waitUntil: "commit" });
    const controls = inSection(page, sectionId).locator(".osechi-TableOfContents-control");
    await controls.nth(everyHeading.length - 1).waitFor();
    const isHydrated = () =>
      page.evaluate((mark) => document.documentElement.hasAttribute(mark), hydratedMark);

    expect(await isHydrated()).toBe(false);
    expect(await controls.allTextContents()).toEqual(everyHeading);
    await controls.evaluateAll((all) => {
      for (const [index, control] of all.entries()) control.setAttribute("data-drawn", `${index}`);
      (all[1] as HTMLElement).focus();
    });
    release();
    await expect.poll(isHydrated).toBe(true);
    await expect
      .poll(() => controls.evaluateAll((all) => all.filter((each) => each.ariaCurrent).length))
      .toBe(1);
    expect(
      await controls.evaluateAll((all) => all.map((control) => control.getAttribute("data-drawn"))),
    ).toEqual(["0", "1", "2", "3"]);
    expect(await controls.nth(1).evaluate((element) => element === document.activeElement)).toBe(
      true,
    );
    await page.unroute(clientScript);
    await focusOn(browser, sectionId, component);
    await caption(
      browser,
      component,
      "読み込み直した後：サーバーが描いた 4 つの項目が残り、2 つ目にフォーカスもある。",
      drawn,
    );
  });
});
