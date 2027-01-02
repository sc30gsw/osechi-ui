import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { pressKey } from "#/tests/support/press-key.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/HoverCardSection.tsx"));

const name = "HoverCard";

describe("HoverCard in a freshly hydrated page", () => {
  test("the pointer opens the card and may go to its button, and it closes as the pointer leaves, on Escape and on a press outside", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "hover-card", name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "hover-card");
    const person = section.getByTestId("hover-card-person");
    const target = person.getByRole("button", { name: "Hana Sato", exact: true });
    const card = inSection(page, "hover-card-portal").getByTestId("hover-card-person-dropdown");
    const calls = () => person.getByTestId("hover-card-person-calls").textContent();
    const away = () => section.getByRole("heading", { name, exact: true }).hover();
    const hides = () => card.waitFor({ state: "hidden" });
    const flip = (setting: string) =>
      person.getByRole("button", { name: setting, exact: true }).click();
    const opens = async () => {
      await target.hover();
      await card.waitFor();
      await settled(page);
    };

    await away();
    await caption(browser, name, "前：ボタンだけがあり、カードは閉じている。", {
      image: "hover",
      parts: [target],
    });
    expect(await target.getAttribute("aria-expanded")).toBe("false");
    await opens();
    await caption(browser, name, "後：ポインターを置くと、下にカードが開いた。", {
      image: "hover",
      parts: [target, card],
    });
    expect(await target.getAttribute("aria-expanded")).toBe("true");
    await card.getByRole("button", { name: "Follow", exact: true }).click();
    await caption(
      browser,
      name,
      "カードへ移っても開いたまま。Follow を押すと Unfollow に変わった。",
      { image: "into-the-card", parts: [target, card] },
    );
    await card.getByRole("button", { name: "Unfollow", exact: true }).waitFor();
    await away();
    await hides();
    expect(await calls()).toBe("open close");

    await opens();
    await pressKey(page, "Escape");
    await hides();
    await caption(browser, name, "Escape を押した後：ポインターはそのままで、閉じた。", {
      image: "into-the-card",
      parts: [target],
    });
    await away();
    await opens();
    await section.getByRole("heading", { name, exact: true }).click();
    await hides();
    expect(await calls()).toBe("open close open dismiss close open dismiss close");

    await flip("With arrow");
    await flip("Far from its target");
    await opens();
    await caption(
      browser,
      name,
      "With arrow と Far from its target をオンにした後：離れて、矢印付きで出た。",
    );
    expect(await card.locator(".osechi-HoverCard-arrow").count()).toBe(1);
    const [on, panel] = await Promise.all([target.boundingBox(), card.boundingBox()]);
    expect((panel?.y ?? 0) - (on?.y ?? 0) - (on?.height ?? 0)).toBeGreaterThan(38);
    await away();
    await hides();
    await flip("Stays at Escape");
    await flip("Without roles");
    await opens();
    await pressKey(page, "Escape");
    await settled(page);
    expect(await card.isVisible()).toBe(true);
    expect(await target.getAttribute("aria-expanded")).toBeNull();
    await away();
    await hides();
    await flip("Disabled");
    await target.hover();
    await settled(page);
    expect(await card.count()).toBe(0);
  });

  test("the keyboard opens the card, goes through its button and link, and goes on after the target", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "hover-card", name);
    const page = playwrightPage(hydrated);
    const person = inSection(page, "hover-card").getByTestId("hover-card-person");
    const target = person.getByRole("button", { name: "Hana Sato", exact: true });
    const card = inSection(page, "hover-card-portal").getByTestId("hover-card-person-dropdown");
    const focused = () => page.evaluate(() => document.activeElement?.textContent ?? "");
    const tab = browser.name === "webkit" ? "Alt+Tab" : "Tab";

    await target.press("Shift");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press(tab);
    await card.waitFor();
    await settled(page);
    await caption(browser, name, "Tab キーでボタンに移ると、すぐにカードが開いた。", {
      image: "keyboard",
      parts: [target, card],
    });
    expect(await focused()).toBe("Hana Sato");
    await page.keyboard.press(tab);
    await caption(browser, name, "もう一度 Tab を押した後：カードの中の Follow に移った。", {
      image: "keyboard",
      parts: [target, card],
    });
    expect(await focused()).toBe("Follow");
    await page.keyboard.press(tab);
    expect(await focused()).toBe("See her work");
    await page.keyboard.press(tab);
    await card.waitFor({ state: "hidden" });
    await caption(browser, name, "リンクの次に Tab を押した後：次のボタンに移り、閉じた。", {
      image: "keyboard",
      parts: [target, person.getByRole("button", { name: "Opens on a tap", exact: true })],
    });
    expect(await focused()).toBe("Opens on a tap");
  });

  test("of the cards of a group one is open at a time, and each describes its target", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "hover-card", name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "hover-card");
    const dish = (called: string) => section.getByRole("button", { name: called, exact: true });
    const cardOf = (called: string) => section.getByTestId(`hover-card-${called}`);

    await dish("Kuromame").hover();
    await cardOf("Kuromame").waitFor();
    await caption(browser, name, "Kuromame に置いた後：少し待って、説明が出た。", {
      image: "group",
      parts: [dish("Kuromame"), cardOf("Kuromame")],
    });
    await dish("Kazunoko").hover();
    await cardOf("Kazunoko").waitFor();
    await cardOf("Kuromame").waitFor({ state: "hidden" });
    await caption(browser, name, "隣の Kazunoko に移った後：待たずに入れ替わった。", {
      image: "group",
      parts: [dish("Kazunoko"), cardOf("Kazunoko")],
    });
    expect(await dish("Kazunoko").getAttribute("aria-describedby")).toBe(
      await cardOf("Kazunoko").getAttribute("id"),
    );
  });

  test("the server writes a card that starts open in place, and Escape closes it", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const html = await (await page.request.get(page.url())).text();
    expect(html).toMatch(/role="tooltip"[^>]*>(?:<!--\$-->)?Each layer holds dishes/);

    await focusOn(browser, "hover-card", name);
    const section = inSection(page, "hover-card");
    const card = section.getByTestId("hover-card-open-dropdown");
    const target = section.getByRole("link", { name: "The box of four layers", exact: true });
    await card.waitFor();
    expect(await target.getAttribute("aria-describedby")).toBe(await card.getAttribute("id"));
    await caption(browser, name, "最初から開くカード：ページを開いた時に出ている。", {
      image: "open-at-start",
      parts: [target, card],
    });
    await pressKey(page, "Escape");
    await card.waitFor({ state: "hidden" });
    expect(await target.getAttribute("aria-describedby")).toBeNull();
    await caption(browser, name, "Escape を押した後：閉じた。", {
      image: "open-at-start",
      parts: [target],
    });
  });
});
