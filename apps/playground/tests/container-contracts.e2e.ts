import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { containerSectionId } from "#/src/sections/container-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/ContainerSection.tsx"));

const component = "Container";

function containerOf(page: Page, text: string) {
  return inSection(page, containerSectionId).getByText(text, { exact: true }).locator("..");
}

async function widths(page: Page, text: string) {
  return containerOf(page, text).evaluate((root) => ({
    drawn: Math.round(root.getBoundingClientRect().width),
    maxWidth: Math.round(Number.parseFloat(getComputedStyle(root).maxWidth)),
    padding: getComputedStyle(root).paddingLeft,
  }));
}

describe("a Container in the Container section", () => {
  test("draws its padding inside its size, and takes the whole width once fluid", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, containerSectionId, component);
    const page = playwrightPage(hydrated);
    await page.setViewportSize({ width: 1280, height: 720 });

    const extraSmall = await widths(page, "Inside the extra small container");
    await caption(
      browser,
      component,
      `Before: size="xs", fluid off. The Container is ${extraSmall.drawn} px wide from edge to edge, its xs size, with its ${extraSmall.padding} side padding inside that width.`,
    );
    expect(extraSmall.drawn).toBe(extraSmall.maxWidth);
    expect(extraSmall.padding).toBe("16px");

    const fluid = await widths(page, "Inside the fluid container");
    const section = await inSection(page, containerSectionId).evaluate((element) =>
      Math.round(element.getBoundingClientRect().width),
    );
    await caption(
      browser,
      component,
      `After: fluid on. The Container takes the whole width of its section, ${fluid.drawn} px, whatever its size says.`,
    );
    expect(fluid.drawn).toBe(section);
    expect(fluid.drawn).toBeGreaterThan(extraSmall.drawn);
  });
});
