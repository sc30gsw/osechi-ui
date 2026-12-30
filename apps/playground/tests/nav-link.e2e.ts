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

const component = "NavLink";
const test = base.extend(showsOnly("../src/sections/NavLinkSection.tsx"));

describe("NavLink in a freshly hydrated page", () => {
  test("a press opens and closes nested links, a page link becomes the active one, and each setting changes the menu", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "nav-link", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "nav-link");
    const reports = section.getByRole("button", { name: /^Reports/ });
    const orders = section.getByRole("link", { name: /^Orders/ });
    const monthly = section.getByRole("link", { name: "Monthly", exact: true });
    const yearly = section.getByRole("link", { name: "Yearly", exact: true });
    const today = section.getByRole("link", { name: "Today", exact: true });
    const bento = section.getByRole("link", { name: /^Bento/ });
    const nested = section.locator(".osechi-NavLink-children").first();
    const chevron = reports.locator(".osechi-NavLink-section").last();
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const styleOf = (target: typeof reports, property: string, pseudo?: string) =>
      target.evaluate(
        (element, read) => getComputedStyle(element, read.pseudo).getPropertyValue(read.property),
        { property, pseudo },
      );
    const menu = section.getByRole("navigation", { name: "Kitchen", exact: true });
    const heard = textOf(section.getByText(/Reports heard/));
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
      const button = section.getByRole("button", { name, exact: true });
      await tell(`${name} を入れる前：${off}`, image, menu, button);
      await toggle(name);
      await expect.poll(read).not.toEqual(before);
      await tell(`${name} を入れた後：${on}`, image, menu, button);
      return async () => {
        await toggle(name);
        await expect.poll(read).toEqual(before);
      };
    };

    await tell("押す前：今いるページは Monthly。", "press-a-page", monthly, yearly);
    expect(await monthly.getAttribute("aria-current")).toBe("page");
    expect(await reports.getAttribute("aria-expanded")).toBe("true");
    await yearly.click();
    await expect.poll(() => yearly.getAttribute("aria-current")).toBe("page");
    expect(await monthly.getAttribute("aria-current")).toBeNull();
    await tell(
      "Yearly を押した後：今いるページの色が Yearly へ移った。",
      "press-a-page",
      monthly,
      yearly,
    );

    await tell(
      "押す前：Reports の下の項目が開いている。",
      "close-and-open",
      reports,
      nested,
      heard,
    );
    await reports.click();
    await yearly.waitFor({ state: "hidden" });
    expect(await reports.getAttribute("aria-expanded")).toBe("false");
    await tell("Reports を押した後：下の項目が閉じた。", "close-and-open", reports, nested, heard);
    await reports.focus();
    await page.keyboard.press("Space");
    await yearly.waitFor();
    await section.getByText(/Reports heard 2 clicks/).waitFor();
    await tell(
      "Space を押した後：また開き、押した回数は 1 回だけ増えた。",
      "close-and-open",
      reports,
      nested,
      heard,
    );

    expect(await today.count()).toBe(0);
    await tell("押す前：href のある Orders は閉じている。", "press-a-link", orders, today);
    await orders.click();
    await today.waitFor();
    await section.getByText(/Orders are open/).waitFor();
    expect(new URL(page.url()).hash).not.toBe("#orders");
    await tell(
      "Orders を押した後：下の項目が開き、リンクはたどらない。",
      "press-a-link",
      orders,
      today,
    );
    await orders.focus();
    await page.keyboard.press("Space");
    await expect.poll(() => today.count()).toBe(0);
    await tell(
      "Space を押した後：閉じて、下の項目がページから消えた。",
      "press-a-link",
      orders,
      today,
    );

    const noRail = await setting("Rail", {
      off: "今いるページは、背景に色が付く。",
      on: "今いるページの左端に棒が付いた。",
      read: () => styleOf(yearly, "content", "::before"),
    });
    await noRail();

    const notRed = await setting("Red", {
      off: "今いるページは、テーマの色。",
      on: "今いるページが赤になった。",
      read: () => styleOf(yearly, "background-color"),
    });
    await notRed();

    await setting("Filled", {
      off: "今いるページの背景は、淡い色。",
      on: "今いるページの背景が、濃い色で塗られた。",
      read: () => styleOf(yearly, "background-color"),
    });
    await setting("White text", {
      off: "文字の色は、背景に合わせて決まる。",
      on: "文字が、どの背景でも白になった。この青では見た目は同じ。",
      read: () => styleOf(yearly, "color"),
    });

    await setting("Large", {
      off: "文字は 14px。",
      on: "文字が 20px になり、下の項目がさらに内側へ入った。",
      read: async () => [
        await styleOf(reports, "font-size"),
        await styleOf(nested, "padding-inline-start"),
      ],
    });
    expect(await styleOf(reports, "font-size")).toBe("20px");

    await setting("Square", {
      off: "角は丸い。",
      on: "角が四角になった。",
      read: () => styleOf(yearly, "border-top-left-radius"),
    });

    await setting("One line", {
      off: "長い名前は折り返す。",
      on: "長い名前が 1 行になり、末尾が省略された。",
      read: () => bento.evaluate((element) => element.getBoundingClientRect().height),
    });

    await setting("Guideline", {
      off: "下の項目に線はない。",
      on: "下の項目の左に線が付いた。",
      read: () => styleOf(nested, "content", "::before"),
    });

    await setting("No indent", {
      off: "下の項目は、内側から始まる。",
      on: "下の項目が、Reports と同じ位置から始まった。",
      read: () => styleOf(nested, "padding-inline-start"),
    });
    expect(await styleOf(nested, "padding-inline-start")).toBe("0px");

    await setting("Still chevron", {
      off: "開いている間、矢印は下を向く。",
      on: "開いていても、矢印は右を向いたままになった。",
      read: () => styleOf(chevron, "transform"),
    });

    await setting("Disabled", {
      off: "Reports は押せる。",
      on: "Reports が薄くなり、押せなくなった。",
      read: () => styleOf(reports, "opacity"),
    });
    await tell(
      "無効な Reports を押す前：下の項目は開いている。",
      "press-disabled",
      reports,
      nested,
      heard,
    );
    await reports.click({ force: true });
    await reports.focus();
    await page.keyboard.press("Enter");
    expect(await reports.getAttribute("aria-expanded")).toBe("true");
    await section.getByText(/Reports heard 2 clicks/).waitFor();
    await tell(
      "押して、Enter も押した後：開いたままで、回数も増えない。",
      "press-disabled",
      reports,
      nested,
      heard,
    );
  });

  test("a press on a disabled link before the page hydrates does not reach the menu that holds it", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const scripts = Promise.withResolvers<void>();
    await page.route(/\.js(?:\?|$)/, async (route) => {
      await scripts.promise;
      await route.continue();
    });
    await page.reload({ waitUntil: "commit" });
    const section = inSection(page, "nav-link");
    const isHydrated = () =>
      page.evaluate((mark) => document.documentElement.hasAttribute(mark), hydratedMark);
    const press = (name: RegExp) => section.getByText(name).click();
    await press(/^Shipped$/);
    await press(/^Reports$/);
    expect(await isHydrated(), "hydrated").toBe(false);
    scripts.resolve();
    await expect.poll(isHydrated).toBe(true);
    await expect
      .poll(() => section.getByText(/The menu heard/).textContent())
      .toContain("Reports heard 1 clicks. The menu heard 1 clicks.");
    await page.unroute(/\.js(?:\?|$)/);
    await focusOn(browser, "nav-link", component);
    const heard = section.getByText(/The menu heard/);
    const early = {
      image: "press-before-ready",
      parts: [section.getByText(/^Shipped$/), textOf(heard)],
    };
    await caption(
      browser,
      component,
      "もう一度押す前：準備の前に押した分は、Reports の 1 回だけが数えられた。",
      early,
    );
    await press(/^Shipped$/);
    expect(await heard.textContent()).toContain("The menu heard 1 clicks.");
    await caption(
      browser,
      component,
      "準備の後に、無効な Shipped をもう一度押した後：メニューの回数は 1 のまま。",
      early,
    );
  });
});
