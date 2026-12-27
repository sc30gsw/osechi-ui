import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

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
    const setting = async (
      name: string,
      { off, on, read }: { off: string; on: string; read: () => Promise<unknown> },
    ) => {
      await settled(page);
      const before = await read();
      await caption(browser, component, `${name}: before (off). ${off}`);
      await button(name).evaluate((element) => (element as HTMLElement).click());
      await expect.poll(read).not.toEqual(before);
      await caption(browser, component, `${name}: after (on). ${on}`);
      return async () => {
        await button(name).evaluate((element) => (element as HTMLElement).click());
        await expect.poll(read).toEqual(before);
      };
    };

    expect(await controls.allTextContents()).toEqual(everyHeading);
    await heading("Sushi rice").evaluate((element) => element.scrollIntoView());
    await expect.poll(() => active.textContent()).toBe("Sushi rice");
    await caption(browser, component, "Press: before. The page is at Sushi rice.");
    await goTo("How often");
    const { y } = (await heading("How often").boundingBox()) ?? { y: -1 };
    expect(Math.round(y)).toBe(96);
    await caption(browser, component, "Press: after one on How often. The page is there.");
    await heading("Wash the rice").evaluate((element) => element.scrollIntoView());
    await expect.poll(() => active.textContent()).toBe("Wash the rice");
    await caption(browser, component, "Scroll: after. The list follows the page back.");
    await list.getByRole("button", { name: "Season the rice", exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => active.textContent()).toBe("Season the rice");
    await caption(browser, component, "Enter on Season the rice: the page goes there.");

    const withGuideline = await setting("No guideline", {
      off: "A line runs along the list.",
      on: "Only the active control has a bar.",
      read: () => styleOf(list, "content", "::after"),
    });
    await withGuideline();

    const notRed = await setting("Red", {
      off: "The bar has the theme's colour.",
      on: "The bar is red.",
      read: () => styleOf(active, "background-color", "::before"),
    });
    await notRed();

    const notPlain = await setting("Plain", {
      off: "The active control is marked.",
      on: "No control looks different.",
      read: () => styleOf(active, "background-color"),
    });
    await notPlain();

    const notLight = await setting("Light", {
      off: "The active control is grey, with a bar.",
      on: "The active control is tinted.",
      read: () => styleOf(active, "background-color"),
    });
    await notLight();

    await setting("Filled", {
      off: "The active control is grey, with a bar.",
      on: "The active control is painted solid.",
      read: () => styleOf(active, "background-color"),
    });
    await setting("White text", {
      off: "The text contrasts with the fill.",
      on: "The text is white on every fill.",
      read: () => styleOf(active, "color"),
    });
    await setting("Square", {
      off: "The corners are round.",
      on: "The corners are square.",
      read: () => styleOf(active, "border-top-left-radius"),
    });

    const often = controls.nth(2);
    await setting("Large", {
      off: "The text is 14 pixels.",
      on: "The text is 20 pixels, and a level goes further in.",
      read: async () => [
        await styleOf(often, "font-size"),
        await styleOf(often, "padding-inline-start"),
      ],
    });
    expect(await styleOf(often, "font-size")).toBe("20px");
    await setting("Wide steps", {
      off: "How often is 18 pixels further in than Wash the rice.",
      on: "How often is 40 pixels further in.",
      read: () => styleOf(often, "padding-inline-start"),
    });
    await setting("Fewer steps", {
      off: "How often is further in.",
      on: "Three levels start at the same place.",
      read: () => styleOf(often, "padding-inline-start"),
    });
    expect(await styleOf(often, "padding-inline-start")).toBe("18px");

    await setting("Own text", {
      off: "Each control is a button with the heading's text.",
      on: "Each control is a link, and the active one says now.",
      read: () => active.textContent(),
    });
    expect(
      await controls.evaluateAll((all) => all.map((each) => each.getAttribute("href"))),
    ).toEqual(["#toc-rice", "#toc-wash", "#toc-often", "#toc-season"]);

    await button("Serving").evaluate((element) => (element as HTMLElement).click());
    await heading("Serve the rice").waitFor({ state: "attached" });
    expect(await controls.count()).toBe(4);
    await caption(browser, component, "Read again: before. Serve the rice is not in the list.");
    await button("Read again").evaluate((element) => (element as HTMLElement).click());
    await expect.poll(() => controls.count()).toBe(5);
    await caption(browser, component, "Read again: after. Serve the rice is in the list.");
  });

  test("the server draws the list, and hydration keeps its elements and the focus on one of them", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    await caption(browser, component, "Hydration: before. The page is about to load again.");
    const page = playwrightPage(hydrated);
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
      "Hydration: after. The controls the server drew are still there.",
    );
  });
});
