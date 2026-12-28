import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DirectionSection.tsx"));

describe("the Direction section in a freshly hydrated page", () => {
  test("the toggle writes rtl on <html>, the page mirrors, and the toggle again brings ltr back", async ({
    browser,
    hydrated,
    screen,
  }) => {
    await focusOn(browser, "direction", "Direction");
    const page = playwrightPage(hydrated);
    const html = page.locator("html");
    const shown = page.getByTestId("direction-shown");
    const toggle = screen.getByRole("button", { name: "Right to left", exact: true });
    const startIsLeftOfEnd = async () => {
      const start = await page.getByTestId("direction-start").boundingBox();
      const end = await page.getByTestId("direction-end").boundingBox();
      if (start === null || end === null) throw new Error("The Button's sections are not shown.");
      return start.x < end.x;
    };

    await caption(browser, "Direction", "Before: ltr. The Start section is left of End.");
    expect(await html.getAttribute("dir")).toBeNull();
    expect(await shown.textContent()).toBe("ltr");
    expect(await toggle.getAttribute("aria-pressed")).toBe("false");
    expect(await startIsLeftOfEnd()).toBe(true);

    await toggle.click();
    await caption(
      browser,
      "Direction",
      "After the toggle: rtl. The page mirrors, Start is right of End.",
    );
    await expect.poll(() => html.getAttribute("dir")).toBe("rtl");
    expect(await shown.textContent()).toBe("rtl");
    expect(await toggle.getAttribute("aria-pressed")).toBe("true");
    await expect.poll(startIsLeftOfEnd).toBe(false);

    await toggle.click();
    await caption(browser, "Direction", "After the toggle again: ltr.");
    await expect.poll(() => html.getAttribute("dir")).toBe("ltr");
    expect(await shown.textContent()).toBe("ltr");
    await expect.poll(startIsLeftOfEnd).toBe(true);
  });

  test("the provider follows a dir the page writes on <html>", async ({ browser, hydrated }) => {
    await focusOn(browser, "direction", "Direction");
    const page = playwrightPage(hydrated);
    const shown = page.getByTestId("direction-shown");
    expect(await shown.textContent()).toBe("ltr");
    await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
    await caption(browser, "Direction", "The page wrote dir=rtl on <html>: the section shows rtl.");
    await expect.poll(() => shown.textContent()).toBe("rtl");
    await page.evaluate(() => document.documentElement.setAttribute("dir", "ltr"));
    await caption(browser, "Direction", "The page wrote dir=ltr on <html>: the section shows ltr.");
    await expect.poll(() => shown.textContent()).toBe("ltr");
  });
});
