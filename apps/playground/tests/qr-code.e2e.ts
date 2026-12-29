import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const component = "QRCode";
const test = base.extend(showsOnly("../src/sections/QRCodeSection.tsx"));

describe("a QR code of a link", () => {
  test("is named by its link, and follows the link and its settings", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "qr-code", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "qr-code");
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const code = section.getByRole("img");
    const modulesAcross = async () => Number((await code.getAttribute("viewBox"))?.split(" ")[2]);

    await caption(browser, component, "Before: a code of a short link.");
    expect(await code.getAttribute("aria-label")).toBe("https://example.com/tea");
    expect(await modulesAcross()).toBe(33);

    await press("Longer link");
    await caption(browser, component, "Longer link: after (on). More and smaller modules.");
    await expect
      .poll(() => code.getAttribute("aria-label"))
      .toBe("https://example.com/tea/sencha?picked=may&grams=100");
    expect(await modulesAcross()).toBeGreaterThan(33);

    await press("Logo");
    await caption(browser, component, "Logo: after (on). It covers the middle.");
    await expect.poll(() => section.locator('[class*="QRCode-logo"]').count()).toBe(1);

    const fill = () =>
      section.locator('[class*="QRCode-svg"]').evaluate((read) => getComputedStyle(read).fill);
    const black = await fill();
    await press("Blue");
    await expect.poll(fill).not.toBe(black);
    await press("Larger");
    await caption(browser, component, "Blue and Larger: after (on).");
    await expect.poll(async () => (await sizeOf(code)).width).toBe(240);

    const before = await modulesAcross();
    await press("Wide margin");
    await caption(browser, component, "Wide margin: after (on). More room around the code.");
    await expect.poll(modulesAcross).toBe(before + 8);

    await press("Named");
    await expect.poll(() => code.getAttribute("aria-label")).toBe("The page of the tea");
  });
});
