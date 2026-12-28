import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/PageValuesSection.tsx"));

const sectionId = "page-values";

function userPrefers(page: Page, languages: readonly string[]) {
  return page.evaluate((next) => {
    Object.defineProperty(navigator, "language", { configurable: true, value: next[0] });
    Object.defineProperty(navigator, "languages", { configurable: true, value: next });
    window.dispatchEvent(new Event("languagechange"));
  }, languages);
}

describe("the page values on a freshly hydrated page", () => {
  test("createBrowserLanguage formats a price in the user's language, and again when it changes", async ({
    browser,
    hydrated,
  }) => {
    const name = "createBrowserLanguage";
    const page = playwrightPage(hydrated);
    await focusOn(browser, sectionId, name);
    const section = inSection(page, sectionId);
    const language = section.getByTestId("page-values-language");
    const price = section.getByTestId("page-values-price");

    await userPrefers(page, ["en-US", "en"]);
    await expect.poll(() => language.textContent()).toBe("en-US");
    expect(await price.textContent()).toBe("€1,234.50");
    await caption(browser, name, "Before: the browser is in en-US. The price reads €1,234.50.");
    await userPrefers(page, ["de-DE", "de"]);
    await expect.poll(() => language.textContent()).toBe("de-DE");
    expect((await price.textContent())?.replace(/\s/g, " ")).toBe("1.234,50 €");
    await caption(browser, name, "After the language changes to de-DE: it reads 1.234,50 €.");
  });

  test("createPreferredLanguages greets in the first preferred language the page has", async ({
    browser,
    hydrated,
  }) => {
    const name = "createPreferredLanguages";
    const page = playwrightPage(hydrated);
    await focusOn(browser, sectionId, name);
    const section = inSection(page, sectionId);
    const greeting = section.getByTestId("page-values-greeting");
    const listed = section.getByTestId("page-values-languages").getByRole("listitem");

    await userPrefers(page, ["en-US", "en"]);
    await expect.poll(() => listed.allTextContents()).toEqual(["en-US", "en"]);
    expect(await greeting.textContent()).toBe("Welcome");
    await caption(browser, name, "Before: the user prefers en-US, then en. The page says Welcome.");
    await userPrefers(page, ["sv-SE", "fr-FR", "en"]);
    await expect.poll(() => listed.allTextContents()).toEqual(["sv-SE", "fr-FR", "en"]);
    expect(await greeting.textContent()).toBe("Bienvenue");
    await caption(
      browser,
      name,
      "After: sv-SE, fr-FR, en. The page has no Swedish, so it is French.",
    );
  });

  test("createNetwork says when the browser goes offline and comes back", async ({
    browser,
    hydrated,
  }) => {
    const name = "createNetwork";
    const page = playwrightPage(hydrated);
    await focusOn(browser, sectionId, name);
    const section = inSection(page, sectionId);
    const status = section.getByTestId("page-values-network");
    const upload = section.getByRole("button", { name: "Upload", exact: true });

    await expect.poll(() => status.textContent()).toBe("You are online. Changes are saved.");
    expect(await upload.isEnabled()).toBe(true);
    await caption(browser, name, "Before: online. Upload can be pressed.");
    await page.context().setOffline(true);
    try {
      await expect
        .poll(() => status.textContent())
        .toBe("You are offline. Changes are kept on this device.");
      expect(await upload.isEnabled()).toBe(false);
      await caption(browser, name, "After the network goes away: offline. Upload is disabled.");
    } finally {
      await page.context().setOffline(false);
    }
    await expect.poll(() => upload.isEnabled()).toBe(true);
    await caption(browser, name, "After it comes back: online again.");
  });

  test("createOrientation follows a turn of the screen", async ({ browser, hydrated }) => {
    const name = "createOrientation";
    const page = playwrightPage(hydrated);
    await page.evaluate(() => {
      const orientation: unknown = Reflect.get(screen, "orientation");
      if (!(orientation instanceof EventTarget)) return;
      for (const [key, value] of [
        ["angle", 90],
        ["type", "portrait-primary"],
      ] as const) {
        Object.defineProperty(orientation, key, { configurable: true, value });
      }
    });
    const follows = await page.evaluate(() => Reflect.has(screen, "orientation"));
    await focusOn(browser, sectionId, name);
    const section = inSection(page, sectionId);
    const layout = section.getByTestId("page-values-orientation");

    expect(await layout.textContent()).toContain("The screen is wide");
    await caption(browser, name, "Before: landscape-primary. The video sits beside its chapters.");
    await page.evaluate(() => {
      const orientation: unknown = Reflect.get(screen, "orientation");
      if (orientation instanceof EventTarget) orientation.dispatchEvent(new Event("change"));
    });
    await expect
      .poll(() => layout.textContent())
      .toContain(follows ? "The screen is upright" : "The screen is wide");
    await caption(
      browser,
      name,
      follows
        ? "After the screen turns: portrait-primary. It sits above them."
        : "After the screen turns: this browser does not say so. It stays beside them.",
    );
  });

  test("createOs shows the search shortcut of the user's system", async ({ browser, hydrated }) => {
    const name = "createOs";
    const page = playwrightPage(hydrated);
    const markup = await (await fetch(page.url())).text();
    await focusOn(browser, sectionId, name);
    const section = inSection(page, sectionId);
    const mac = await page.evaluate(() => navigator.userAgent.includes("Macintosh"));

    expect(markup).toMatch(/data-testid="page-values-os"[^>]*>(<!--.*?-->)*undetermined/);
    await caption(
      browser,
      name,
      "Before: the server cannot know the system, so it sent undetermined.",
    );
    await expect
      .poll(() => section.getByTestId("page-values-shortcut").textContent())
      .toBe(mac ? "⌘ K" : "Ctrl K");
    expect(await section.getByTestId("page-values-os").textContent()).not.toBe("undetermined");
    await caption(browser, name, "After hydration: the page names the system and its shortcut.");
  });

  test("createPreferredColorScheme follows the system's scheme", async ({ browser, hydrated }) => {
    const name = "createPreferredColorScheme";
    const page = playwrightPage(hydrated);
    await focusOn(browser, sectionId, name);
    const scheme = inSection(page, sectionId).getByTestId("page-values-scheme");

    await page.emulateMedia({ colorScheme: "light" });
    await expect.poll(() => scheme.textContent()).toBe("light");
    await caption(browser, name, "Before: the system asks for light.");
    await page.emulateMedia({ colorScheme: "dark" });
    await expect.poll(() => scheme.textContent()).toBe("dark");
    await caption(browser, name, "After the system turns dark: the page reads dark.");
  });
});
