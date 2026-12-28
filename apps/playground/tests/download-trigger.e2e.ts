import { readFile } from "node:fs/promises";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const name = "DownloadTrigger";
const test = base.extend(showsOnly("../src/sections/DownloadTriggerSection.tsx"));

const order = "box,price\nThree-tier,18000";

describe("DownloadTrigger in a freshly hydrated page", () => {
  test("a click saves the order as a file, the button loads while a function makes the order, and a failure is told", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "download-trigger", name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "download-trigger");
    const press = (label: string) =>
      section.getByRole("button", { name: label, exact: true }).click();
    const button = section.getByRole("button", { name: "Download your order", exact: true });
    const shown = () => section.getByRole("status").textContent();
    const isLoading = async () => (await button.getAttribute("data-loading")) !== null;

    expect(await shown()).toBe("Nothing saved yet");
    await caption(browser, name, "Before: nothing is saved.");
    const saved = page.waitForEvent("download");
    await button.click();
    const file = await saved;
    expect(file.suggestedFilename()).toBe("osechi-order.csv");
    expect(await readFile(await file.path(), "utf8")).toBe(order);
    await expect.poll(shown).toBe("Saved osechi-order.csv");
    await caption(browser, name, "After a click: the browser saved osechi-order.csv.");

    await press("Made at each click");
    const made = page.waitForEvent("download");
    await button.click();
    await expect.poll(isLoading).toBe(true);
    await caption(browser, name, "data is a function: the button loads while the order is made.");
    expect((await made).suggestedFilename()).toBe("osechi-order.csv");
    await expect.poll(isLoading).toBe(false);
    await caption(browser, name, "The order is made: the file is saved and loading ends.");

    await press("Kitchen closed");
    await button.click();
    await expect.poll(shown).toBe("Error: The kitchen is closed");
    expect(await isLoading()).toBe(false);
    await caption(browser, name, "The function failed: onError is told, and loading ends.");
  });
});
