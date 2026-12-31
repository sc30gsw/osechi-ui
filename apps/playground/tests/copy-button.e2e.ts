import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/CopyButtonSection.tsx"));

const name = "CopyButton";

describe("CopyButton in a freshly hydrated page", () => {
  test("a click copies the link, the button says Copied for its timeout and keeps focus, and a paste gives the link back", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "copy-button", name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "copy-button");
    if (browser.name === "chromium") {
      await page.context().grantPermissions(["clipboard-write"]);
    }
    await page.evaluate(() => {
      const field = document.createElement("textarea");
      field.setAttribute("aria-label", "Pasted text");
      document.getElementById("copy-button")?.append(field);
    });
    const field = section.getByRole("textbox", { name: "Pasted text", exact: true });
    const control = section.getByRole("button", { name: /^(Copy link|Copied)$/ });
    const text = () => control.textContent();
    const focused = () => control.evaluate((button) => button === document.activeElement);
    const toggle = (label: string) =>
      section.getByRole("button", { name: label, exact: true }).click();
    const pasted = async () => {
      await field.fill("");
      await field.press("ControlOrMeta+V");
      return field.inputValue();
    };

    expect(await text()).toBe("Copy link");
    await caption(browser, name, "Before: the button says Copy link, and the field is empty.");
    await control.click();
    await expect.poll(text).toBe("Copied");
    expect(await focused()).toBe(true);
    await caption(browser, name, "After a click: it says Copied.", 400);
    await expect.poll(text).toBe("Copy link");
    expect(await focused()).toBe(true);
    await caption(browser, name, "One second later: it says Copy link again and has kept focus.");
    expect(await pasted()).toBe("https://example.com/menu");
    await caption(browser, name, "After a paste: the field holds the link to the menu.");

    await toggle("Stay for 4 seconds");
    await control.click();
    await expect.poll(text).toBe("Copied");
    await caption(browser, name, "timeout is 4000: 1.6 seconds after a click it says Copied.");
    expect(await text()).toBe("Copied");
    await expect.poll(text, { timeout: 8000 }).toBe("Copy link");
    await caption(browser, name, "4 seconds after the click: it says Copy link again.");

    await toggle("Link to the drinks");
    await control.click();
    await expect.poll(text).toBe("Copied");
    expect(await pasted()).toBe("https://example.com/drinks");
    await caption(browser, name, "value changed: a click and a paste give the link to the drinks.");
  });
});
