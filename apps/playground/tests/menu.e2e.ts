import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { pressKey } from "#/tests/support/press-key.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/MenuSection.tsx"));

const name = "Menu";
const longerThanTheCloseDelay = 300;

describe("Menu in a freshly hydrated page", () => {
  test("a press opens it, the keys and letters move through its items, and an item picks and closes", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "menu", name, ["[data-osechi-shared-portal-node]"]);
    const page = playwrightPage(hydrated);
    const card = inSection(page, "menu").getByTestId("menu-file");
    const target = card.getByRole("button", { name: "Edit the file", exact: true });
    const dropdown = inSection(page, "menu-portal").getByTestId("menu-file-dropdown");
    const picked = () => card.getByTestId("menu-file-picked").textContent();
    const focused = () => page.evaluate(() => document.activeElement?.textContent ?? "");
    const opens = async () => {
      await target.click();
      await dropdown.waitFor();
      await expect
        .poll(() => dropdown.evaluate((element) => element === document.activeElement))
        .toBe(true);
      await settled(page);
    };
    const closes = () => dropdown.waitFor({ state: "hidden" });
    const flip = (setting: string) =>
      card.getByRole("button", { name: setting, exact: true }).click();

    await caption(browser, name, "押す前：一覧は閉じている。", {
      image: "press-and-pick",
      parts: [target],
    });
    expect(await target.getAttribute("aria-haspopup")).toBe("menu");
    expect(await dropdown.count()).toBe(0);

    await opens();
    await caption(browser, name, "押した後：ボタンの下に一覧が開いた。", {
      image: "press-and-pick",
      parts: [target, dropdown],
    });
    await pressKey(page, "ArrowDown");
    expect(await focused()).toContain("Rename");
    await pressKey(page, "ArrowDown");
    await caption(
      browser,
      name,
      "下矢印を2回押した後：無効な Move を飛ばし、Duplicate に移った。",
      {
        image: "press-and-pick",
        parts: [target, dropdown, dropdown.getByRole("menuitem", { name: /Duplicate/ })],
      },
    );
    expect(await focused()).toContain("Duplicate");
    await pressKey(page, "End");
    await pressKey(page, "ArrowDown");
    expect(await focused()).toContain("Rename");
    await page.keyboard.type("de");
    await caption(browser, name, "d、e と打った後：Delete に移った。");
    expect(await focused()).toBe("Delete");
    await pressKey(page, "Enter");
    await closes();
    await caption(
      browser,
      name,
      "Enter を押した後：Delete が選ばれ、一覧が閉じ、ボタンに戻った。",
      {
        image: "press-and-pick",
        parts: [target],
      },
    );
    expect(await picked()).toBe("Delete");
    expect(await target.evaluate((element) => element === document.activeElement)).toBe(true);
    expect(await card.getByTestId("menu-file-calls").textContent()).toBe("open close");

    await flip("Ends stop");
    await opens();
    await pressKey(page, "End");
    await pressKey(page, "ArrowDown");
    await caption(
      browser,
      name,
      "Ends stop をオンにした後：最後の項目で下矢印を押しても動かない。",
    );
    expect(await focused()).toBe("Delete");
    await pressKey(page, "Escape");
    await closes();

    await flip("Stays open on a press");
    await flip("Filled");
    await opens();
    await dropdown.getByRole("menuitem", { name: /Duplicate/ }).click();
    await settled(page);
    await caption(
      browser,
      name,
      "Stays open on a press と Filled をオンにした後：押しても開いたまま。",
    );
    expect(await picked()).toBe("Duplicate");
    expect(await dropdown.isVisible()).toBe(true);
    await target.click();
    await closes();
  });

  test("the pointer opens it, may cross to its items, and a press keeps it open", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "menu", name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "menu");
    const byHover = section.getByTestId("menu-hover-dropdown");
    const hovered = section.getByRole("button", { name: "Open on hover", exact: true });
    await caption(browser, name, "乗せる前：一覧は閉じている。", {
      image: "hover",
      parts: [hovered],
    });
    expect(await byHover.isVisible()).toBe(false);
    await hovered.hover();
    await byHover.waitFor();
    await byHover.getByRole("menuitem", { name: "Week", exact: true }).hover();
    await settled(page);
    await caption(browser, name, "乗せた後：一覧が開き、項目へ移っても開いたまま。", {
      image: "hover",
      parts: [hovered, byHover],
    });
    expect(await byHover.isVisible()).toBe(true);
    await section.getByRole("heading", { name, exact: true }).hover();
    await byHover.waitFor({ state: "hidden" });

    const either = section.getByRole("button", { name: "Open on hover or press", exact: true });
    const kept = section.getByTestId("menu-click-hover-dropdown");
    await caption(browser, name, "押す前：一覧は閉じている。", {
      image: "pinned",
      parts: [either],
    });
    expect(await kept.isVisible()).toBe(false);
    await either.click();
    await kept.waitFor();
    await section.getByRole("heading", { name, exact: true }).hover();
    await page.waitForTimeout(longerThanTheCloseDelay);
    await settled(page);
    await caption(browser, name, "押した後：ポインターが離れても開いたまま。", {
      image: "pinned",
      parts: [either, kept],
    });
    expect(await kept.isVisible()).toBe(true);
    await section.getByRole("heading", { name, exact: true }).click();
    await kept.waitFor({ state: "hidden" });
  });

  test("the server's HTML names the target's menu, and the app holds whether it is open", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const html = await (await page.request.get(page.url())).text();
    expect(html).toMatch(/<button(?=[^>]*aria-haspopup="menu")[^>]*aria-expanded="false"[^>]*>/);

    await focusOn(browser, "menu", name);
    const card = inSection(page, "menu").getByTestId("menu-account");
    const dropdown = card.getByTestId("menu-account-dropdown");
    await card.getByRole("button", { name: "Hana Sato", exact: true }).click();
    await dropdown.waitFor();
    await settled(page);
    await caption(browser, name, "押す前：音はオンで、項目は Turn sound off。", {
      image: "stays-open",
      parts: [dropdown.getByRole("menuitem", { name: "Turn sound off", exact: true })],
    });
    await dropdown.getByRole("menuitem", { name: "Turn sound off", exact: true }).click();
    await dropdown.getByRole("menuitem", { name: "Turn sound on", exact: true }).waitFor();
    await caption(browser, name, "押した後：項目が Turn sound on に変わり、一覧は開いたまま。", {
      image: "stays-open",
      parts: [dropdown.getByRole("menuitem", { name: "Turn sound on", exact: true })],
    });
    expect(await card.getByTestId("menu-account-state").textContent()).toBe("open");
    await dropdown.getByRole("menuitem", { name: "Sign out", exact: true }).click();
    await dropdown.waitFor({ state: "hidden" });
    expect(await card.getByTestId("menu-account-state").textContent()).toBe("closed");
  });

  test("checkbox and radio items change on a press and leave the menu open", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "menu", name);
    const page = playwrightPage(hydrated);
    const card = inSection(page, "menu").getByTestId("menu-view");
    const dropdown = card.getByTestId("menu-view-dropdown");
    const state = () => card.getByTestId("menu-view-state").textContent();
    const row = (label: string) => dropdown.locator("[data-menu-item]", { hasText: label });

    await card.getByRole("button", { name: "Change the view", exact: true }).click();
    await dropdown.waitFor();
    await settled(page);
    const ticks = {
      image: "tick",
      parts: [row("Show the grid"), row("Show the rulers")],
    };
    const dots = { image: "dot", parts: [row("Small"), row("Large")] };
    await caption(browser, name, "押す前：grid に印があり、rulers にはない。", ticks);
    expect(await row("Show the grid").getAttribute("aria-checked")).toBe("true");
    expect(await state()).toBe("grid small not wrapped");

    await row("Show the rulers").click();
    await row("Show the grid").click();
    await caption(
      browser,
      name,
      "両方を押した後：rulers に印が付き、grid の印が消えた。一覧は開いたまま。",
      ticks,
    );
    expect(await state()).toBe("rulers small not wrapped");

    await caption(browser, name, "押す前：Small に丸印がある。", dots);
    await row("Large").click();
    await caption(browser, name, "Large を押した後：丸印が Small から Large に移った。", dots);
    expect(await row("Small").getAttribute("aria-checked")).toBe("false");
    expect(await state()).toBe("rulers large not wrapped");

    await pressKey(page, "Home");
    await pressKey(page, "ArrowDown");
    const wrapped = { image: "space", parts: [row("Wrap the lines")] };
    await caption(browser, name, "Space を押す前：Wrap the lines に印はない。", wrapped);
    await pressKey(page, "Space");
    await caption(browser, name, "Space を押した後：Wrap the lines に印が付いた。", wrapped);
    expect(await state()).toBe("rulers large wrapped");
    expect(await dropdown.isVisible()).toBe(true);
  });

  test("a menu keeps what its items check, and an item with closeMenuOnClick closes it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "menu", name);
    const page = playwrightPage(hydrated);
    const card = inSection(page, "menu").getByTestId("menu-sort");
    const dropdown = card.getByTestId("menu-sort-dropdown");
    const row = (label: string) => dropdown.locator("[data-menu-item]", { hasText: label });
    const isChecked = (label: string) => row(label).getAttribute("aria-checked");
    const opens = async () => {
      await card.getByRole("button", { name: "Sort the list", exact: true }).click();
      await dropdown.waitFor();
      await settled(page);
    };

    const held = {
      image: "held-by-the-app",
      parts: [row("Newest first"), row("Oldest first"), row("Deleted files")],
    };
    const kept = { image: "closes-and-keeps", parts: [row("Every file"), row("My files")] };

    await opens();
    await caption(browser, name, "押す前：Newest first と Deleted files に印がある。", held);
    await row("Oldest first").click();
    await row("Deleted files").click();
    await caption(
      browser,
      name,
      "両方を押した後：Oldest first に印が移り、Deleted files の印は消えた。",
      held,
    );
    expect(await isChecked("Newest first")).toBe("false");
    expect(await isChecked("Deleted files")).toBe("false");
    expect(await card.getByTestId("menu-sort-state").textContent()).toBe("oldest");

    await caption(browser, name, "押す前：Every file に印がある。", kept);
    await row("My files").click();
    await dropdown.waitFor({ state: "hidden" });
    await opens();
    await caption(
      browser,
      name,
      "My files を押して閉じ、開き直した後：印が My files に残っている。",
      kept,
    );
    expect(await isChecked("My files")).toBe("true");
    expect(await isChecked("Every file")).toBe("false");
  });
});
