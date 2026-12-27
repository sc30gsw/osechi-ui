import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator, Page } from "playwright";
import { collapseNames, collapseSection, collapseValues } from "#/src/sections/collapse-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { openHydrated, test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { computed } from "#/tests/support/playground.ts";

const test = base.extend(showsOnly("../src/sections/CollapseSection.tsx"));

const sectionId = collapseValues.href.slice(1);

function rootOf(page: Page | Locator, name: string): Locator {
  return page.getByText(name, { exact: true }).locator("..");
}

function sizeOf(root: Locator, side: "height" | "width"): Promise<number> {
  return root.evaluate((node, read) => node.getBoundingClientRect()[read], side);
}

function count(page: Page, name: string): Promise<string | null> {
  return page.getByText(name).locator("output").textContent();
}

function isOnTop(section: Locator, name: string): Promise<boolean> {
  return section.getByText(name, { exact: true }).evaluate((node) => {
    const { left, top, width, height } = node.getBoundingClientRect();
    return document.elementFromPoint(left + width / 2, top + height / 2) === node;
  });
}

describe("the Collapse section in a freshly hydrated page", () => {
  test("the toggle collapses each Collapse over its duration and expands it again, calling its handlers once per change", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    await focusOn(hydrated, sectionId, collapseSection);
    const toggle = page.getByRole("button", { name: collapseNames.toggle, exact: true });
    const vertical = rootOf(page, collapseNames.vertical);
    const horizontal = rootOf(page, collapseNames.horizontal);
    const size = collapseValues.contentSize;

    expect(await computed(vertical, "transition-duration")).toBe(
      `${collapseValues.duration / 1000}s`,
    );
    await caption(hydrated, collapseSection, "Before the toggle: each Collapse is expanded.");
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
    await caption(
      hydrated,
      collapseSection,
      "After the toggle: each is collapsed, one start and one end.",
    );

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
    await caption(hydrated, collapseSection, "After a second toggle: each is expanded again.");
  });

  test("content that reaches past the box shows while expanded, and is cut while the size moves", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    await focusOn(hydrated, sectionId, collapseSection);
    const section = inSection(page, sectionId);
    const toggle = section.getByRole("button", { name: collapseNames.toggle, exact: true });
    const vertical = rootOf(section, collapseNames.vertical);

    await caption(hydrated, collapseSection, "Before: expanded. The text beside the box shows.");
    await expect.poll(() => isOnTop(section, collapseNames.outside)).toBe(true);
    await toggle.click();
    await expect.poll(() => computed(vertical, "overflow-x")).toBe("clip");
    expect(await isOnTop(section, collapseNames.outside)).toBe(false);
    await expect.poll(() => count(page, collapseNames.ended)).toBe("1");
    await caption(hydrated, collapseSection, "After the toggle: collapsed. The content is hidden.");
    await toggle.click();
    await expect.poll(() => count(page, collapseNames.ended)).toBe("2");
    await caption(
      hydrated,
      collapseSection,
      "After a second toggle: the text beside the box is back.",
    );
    await expect.poll(() => isOnTop(section, collapseNames.outside)).toBe(true);
  });

  test("a horizontal Collapse that lays its content out as a flex row grows from no width", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    await focusOn(hydrated, sectionId, collapseSection);
    const section = inSection(page, sectionId);
    const toggle = section.getByRole("button", { name: collapseNames.toggle, exact: true });
    const horizontal = rootOf(section, collapseNames.horizontal);

    await toggle.click();
    await expect.poll(() => horizontal.isVisible()).toBe(false);
    await caption(hydrated, collapseSection, "Before: the horizontal flex row is collapsed.");
    await toggle.click();
    await expect
      .poll(async () => {
        const width = await sizeOf(horizontal, "width");
        return width > 0 && width < collapseValues.contentSize;
      })
      .toBe(true);
    await expect.poll(() => computed(horizontal, "display")).toBe("flex");
    await caption(hydrated, collapseSection, "After: it grew to the width of its content.");
    expect(await sizeOf(horizontal, "width")).toBe(collapseValues.contentSize);
  });

  test("where the user asks for reduced motion, each Collapse collapses and expands at once", async ({
    app,
    hydrated,
    pagePath,
  }) => {
    await hydrated.emulateMedia({ reducedMotion: "reduce" });
    await openHydrated(app, hydrated, pagePath);
    const page = playwrightPage(hydrated);
    await focusOn(hydrated, sectionId, collapseSection);
    const toggle = page.getByRole("button", { name: collapseNames.toggle, exact: true });
    const vertical = rootOf(page, collapseNames.vertical);

    expect(await computed(vertical, "transition-duration")).toBe("0s");
    await caption(hydrated, collapseSection, "Reduced motion, before the toggle: expanded.");
    await toggle.click();
    await expect.poll(() => vertical.isVisible(), { timeout: 200 }).toBe(false);
    await expect.poll(() => count(page, collapseNames.ended)).toBe("1");
    await caption(
      hydrated,
      collapseSection,
      "Reduced motion, after the toggle: collapsed at once.",
    );
    await toggle.click();
    await expect.poll(() => vertical.isVisible(), { timeout: 200 }).toBe(true);
    expect(await sizeOf(vertical, "height")).toBe(collapseValues.contentSize);
  });

  test("a Collapse inside another opens on its own, and the outer one grows with it", async ({
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    await focusOn(hydrated, sectionId, collapseSection);
    const section = inSection(page, sectionId);
    const press = (name: string) =>
      section
        .getByRole("button", { name, exact: true })
        .and(section.locator("[aria-expanded]"))
        .click();
    const outer = section.locator(`[role=group][aria-label="${collapseNames.outer}"]`);
    const inner = section.locator(`[role=group][aria-label="${collapseNames.inner}"]`);
    const settled = (root: Locator) =>
      expect.poll(() => root.evaluate((node) => (node as HTMLElement).style.height)).toBe("");

    await caption(hydrated, collapseSection, "Before: Order details is closed.");
    expect(await outer.isVisible()).toBe(false);
    await press(collapseNames.outer);
    await expect.poll(() => outer.isVisible()).toBe(true);
    await settled(outer);
    expect(await inner.isVisible()).toBe(false);
    const closed = await sizeOf(outer, "height");
    await caption(hydrated, collapseSection, "Before: the one inside it is closed.");
    await press(collapseNames.inner);
    await expect.poll(() => inner.isVisible()).toBe(true);
    await settled(inner);
    expect(await sizeOf(outer, "height")).toBeGreaterThan(closed);
    await caption(
      hydrated,
      collapseSection,
      "After: the inner one is open, and the outer one has grown.",
    );
  });

  test("the fade and the pace of a Collapse each have a setting", async ({ hydrated }) => {
    const page = playwrightPage(hydrated);
    await focusOn(hydrated, sectionId, collapseSection);
    const section = inSection(page, sectionId);
    const outer = section.locator(`[role=group][aria-label="${collapseNames.outer}"]`);
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();

    await caption(hydrated, collapseSection, "Without the fade: before (off). It fades in.");
    expect(await computed(outer, "opacity")).toBe("0");
    await toggle("Without the fade");
    await caption(hydrated, collapseSection, "Without the fade: after (on). Only the size moves.");
    await expect.poll(() => computed(outer, "opacity")).toBe("1");
    expect(await computed(outer, "transition-property")).not.toContain("opacity");

    await caption(hydrated, collapseSection, "At an even speed: before (off). It eases.");
    expect(await computed(outer, "transition-timing-function")).not.toContain("linear");
    await toggle("At an even speed");
    await caption(hydrated, collapseSection, "At an even speed: after (on). It is linear.");
    await expect.poll(() => computed(outer, "transition-timing-function")).toContain("linear");
  });
});
