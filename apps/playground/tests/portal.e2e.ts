import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";

describe("the Portal section in a freshly hydrated page", () => {
  test("portals render in the shared node, a node of their own, the selected element and in place", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const shared = page.getByTestId("portal-shared");
    await expect.poll(() => shared.count()).toBe(1);
    expect(
      await shared.locator("..").getAttribute("data-osechi-shared-portal-node"),
    ).not.toBeNull();
    expect(await shared.locator("..").getAttribute("data-portal")).toBe("true");

    const own = page.getByTestId("portal-own-content").locator("..");
    expect(await own.getAttribute("id")).toBe("portal-own");
    expect(await own.getAttribute("class")).toContain("portal-own");
    expect(await own.getAttribute("data-osechi-shared-portal-node")).toBeNull();
    expect(await own.getAttribute("data-ref")).toBe("Portal");

    expect(await page.getByTestId("portal-target").getByTestId("portal-selected").count()).toBe(1);
    expect(
      await page
        .getByTestId("portal-in-place")
        .locator("xpath=ancestor::section[@id='portal']")
        .count(),
    ).toBe(1);
  });

  test("a focus trap holds focus in its element while it is active, and lets go when it is not", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const toggle = page.getByRole("button", { name: "Hold focus", exact: true });
    await toggle.click();
    const trap = page.getByRole("group", { name: "Focus trap" });
    await expect
      .poll(() => trap.evaluate((node) => node.contains(document.activeElement)))
      .toBe(true);
    for (let press = 0; press < 4; press += 1) {
      await page.keyboard.press("Tab");
      expect(await trap.evaluate((node) => node.contains(document.activeElement))).toBe(true);
    }
    await toggle.click({ force: true });
    await toggle.focus();
    for (let press = 0; press < 3; press += 1) await page.keyboard.press("Tab");
    expect(await trap.evaluate((node) => node.contains(document.activeElement))).toBe(false);
  });
});
