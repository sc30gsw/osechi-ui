import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/PageEffectsSection.tsx"));

const sectionId = "page-effects";

function tabIcons(page: Page): Promise<(string | null)[]> {
  return page.evaluate(() =>
    Array.from(document.head.querySelectorAll('link[rel*="icon"]'), (link) =>
      link.getAttribute("href"),
    ),
  );
}

describe("the page effects on a freshly hydrated page", () => {
  test("createDocumentTitle puts the unread count in the tab's title, and takes it out again", async ({
    browser,
    hydrated,
  }) => {
    const name = "createDocumentTitle";
    const page = playwrightPage(hydrated);
    await focusOn(browser, sectionId, name);
    const section = inSection(page, sectionId);
    const receive = section.getByRole("button", { name: "Receive a message", exact: true });

    const before = await page.title();
    await caption(browser, name, `Before: no message yet. The tab's title is "${before}".`);
    await receive.click();
    await receive.click();
    await expect.poll(() => page.title()).toBe("(2) Mail");
    await caption(browser, name, `After two messages: the title is "${await page.title()}".`);
    await section.getByRole("button", { name: "Read them all", exact: true }).click();
    await expect.poll(() => page.title()).toBe("Mail");
    await caption(browser, name, `After reading them: the title is "${await page.title()}".`);
  });

  test("createFavicon changes the tab's one icon with the unread count", async ({
    browser,
    hydrated,
  }) => {
    const name = "createFavicon";
    const page = playwrightPage(hydrated);
    await focusOn(browser, sectionId, name);
    const section = inSection(page, sectionId);

    await section.getByRole("button", { name: "Read them all", exact: true }).click();
    await expect.poll(async () => (await tabIcons(page)).join()).toContain("%234b5563");
    await caption(browser, name, "Before: nothing unread. The tab's icon is the grey one.");
    await section.getByRole("button", { name: "Receive a message", exact: true }).click();
    await expect.poll(async () => (await tabIcons(page)).join()).toContain("%23b91c1c");
    expect(await tabIcons(page)).toHaveLength(1);
    await caption(
      browser,
      name,
      "After a message: the tab's icon is the red one, and the only one.",
    );
  });

  test("createLogger logs a component's mount, each change of its values and its unmount", async ({
    browser,
    hydrated,
  }) => {
    const name = "createLogger";
    const page = playwrightPage(hydrated);
    const logged: string[] = [];
    page.on("console", (message) => {
      if (message.text().startsWith("Basket")) logged.push(message.text());
    });
    await focusOn(browser, sectionId, name);
    const section = inSection(page, sectionId);
    const add = section.getByRole("button", { name: "Add an item", exact: true });

    await caption(browser, name, "Before: no basket on the page. The console is empty.");
    await add.click();
    await add.click();
    await expect.poll(() => logged).toEqual(["Basket mounted 1", "Basket updated 2"]);
    await caption(browser, name, `After two items, the console says:\n${logged.join("\n")}`);
    await section.getByRole("button", { name: "Remove the basket", exact: true }).click();
    await expect
      .poll(() => logged)
      .toEqual(["Basket mounted 1", "Basket updated 2", "Basket unmounted"]);
    await caption(browser, name, `After the basket is removed:\n${logged.join("\n")}`);
  });
});
