import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator, Page } from "playwright";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import { collapseNames, collapseValues } from "#/src/sections/collapse-setups.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { hydrationTimeout } from "#/tests/support/readiness.ts";
import { computed } from "#/tests/support/playground.ts";

function showTheSection(page: Page): Promise<void> {
  return page
    .getByRole("heading", { name: collapseNames.link, exact: true })
    .evaluate((node) => node.scrollIntoView({ block: "start" }));
}

function rootOf(page: Page, name: string): Locator {
  return page.getByText(name, { exact: true }).locator("..");
}

function sizeOf(root: Locator, side: "height" | "width"): Promise<number> {
  return root.evaluate((node, read) => node.getBoundingClientRect()[read], side);
}

function count(page: Page, name: string): Promise<string | null> {
  return page.getByText(name).locator("output").textContent();
}

describe("the Collapse section in a freshly hydrated page", () => {
  test("the toggle collapses each Collapse over its duration and expands it again, calling its handlers once per change", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    await showTheSection(page);
    const toggle = page.getByRole("button", { name: collapseNames.toggle, exact: true });
    const vertical = rootOf(page, collapseNames.vertical);
    const horizontal = rootOf(page, collapseNames.horizontal);
    const size = collapseValues.contentSize;

    expect(await computed(vertical, "transition-duration")).toBe(
      `${collapseValues.duration / 1000}s`,
    );
    await toggle.click();
    const partway = async (root: Locator, side: "height" | "width") => {
      const now = await sizeOf(root, side);
      return now > 0 && now < size;
    };
    await expect
      .poll(async () => [await partway(vertical, "height"), await partway(horizontal, "width")])
      .toEqual([true, true]);
    await expect.poll(() => vertical.isVisible()).toBe(false);
    await expect.poll(() => count(page, collapseNames.ended)).toBe("1");
    expect(await count(page, collapseNames.started)).toBe("1");
    await expect.poll(() => page.getByText(collapseNames.unmounted).count()).toBe(0);
    const kept = rootOf(page, collapseNames.displayNone);
    await expect
      .poll(() => kept.evaluate((node) => (node as HTMLElement).style.display))
      .toBe("none");

    await toggle.click();
    const regions = [collapseNames.unmountedRegion, collapseNames.displayNoneRegion].map((name) =>
      page.getByLabel(name, { exact: true }),
    );
    await expect
      .poll(() => Promise.all(regions.map((region) => partway(region, "height"))))
      .toEqual([true, true]);
    await expect.poll(() => count(page, collapseNames.ended)).toBe("2");
    expect(await count(page, collapseNames.started)).toBe("2");
    expect(await sizeOf(vertical, "height")).toBe(size);
    expect(await sizeOf(horizontal, "width")).toBe(size);
    await expect.poll(() => page.getByText(collapseNames.unmounted).isVisible()).toBe(true);
  });

  test("where the user asks for reduced motion, each Collapse collapses and expands at once", async ({
    hydrated,
  }) => {
    await hydrated.emulateMedia({ reducedMotion: "reduce" });
    await hydrated.reload();
    await hydrated
      .locator(`html[${hydratedMark}]`)
      .waitFor({ state: "attached", timeout: hydrationTimeout });
    const page = playwrightPage(hydrated);
    await showTheSection(page);
    const toggle = page.getByRole("button", { name: collapseNames.toggle, exact: true });
    const vertical = rootOf(page, collapseNames.vertical);

    expect(await computed(vertical, "transition-duration")).toBe("0s");
    await toggle.click();
    await expect.poll(() => vertical.isVisible(), { timeout: 200 }).toBe(false);
    await expect.poll(() => count(page, collapseNames.ended)).toBe("1");
    await toggle.click();
    await expect.poll(() => vertical.isVisible(), { timeout: 200 }).toBe(true);
    expect(await sizeOf(vertical, "height")).toBe(collapseValues.contentSize);
  });
});
