import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { boxSectionId } from "#/src/sections/box-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/BoxSection.tsx"));

const component = "Box";

function variantOf(page: Page, text: string) {
  return inSection(page, boxSectionId)
    .getByText(text, { exact: true })
    .getAttribute("data-variant");
}

function styleOf(page: Page, text: string, properties: readonly string[]) {
  return inSection(page, boxSectionId)
    .getByText(text, { exact: true })
    .evaluate(
      (root, read) =>
        Object.fromEntries(
          read.map((name) => [name, getComputedStyle(root).getPropertyValue(name)]),
        ),
      properties,
    );
}

function tokenAs(page: Page, property: string, value: string) {
  return inSection(page, boxSectionId).evaluate(
    (section, [name, written]) => {
      const probe = document.createElement("span");
      probe.style.setProperty(name, written);
      section.append(probe);
      const computed = getComputedStyle(probe).getPropertyValue(name);
      probe.remove();
      return computed;
    },
    [property, value] as const,
  );
}

describe("a Box in the style props section", () => {
  test('writes data-variant="" for an empty variant and none for no variant', async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, boxSectionId, component);
    const page = playwrightPage(hydrated);

    await caption(
      browser,
      component,
      "Before: the Box given no variant. Its root has no data-variant attribute.",
    );
    expect(await variantOf(page, "No variant")).toBe(null);

    await caption(
      browser,
      component,
      'After: the Box given variant="". Its root has data-variant="", an empty value.',
    );
    expect(await variantOf(page, "Empty variant")).toBe("");
  });

  test("resolves ff keywords, bd with and without a width, a negative spacing key and dimmed through the theme", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, boxSectionId, component);
    const page = playwrightPage(hydrated);

    await caption(
      browser,
      component,
      'Before: ff="Courier New, monospace", a family name. The Box takes that family as written.',
    );
    expect(await styleOf(page, "Monospace family by name", ["font-family"])).toEqual({
      "font-family": await tokenAs(page, "font-family", "Courier New, monospace"),
    });

    await caption(
      browser,
      component,
      'After: ff="monospace", a keyword. The Box takes the theme\'s monospace family.',
    );
    expect(await styleOf(page, "Monospace family by keyword", ["font-family"])).toEqual({
      "font-family": await tokenAs(page, "font-family", "var(--osechi-font-family-monospace)"),
    });

    await caption(
      browser,
      component,
      'After: bd="2 solid red.6". The width with no unit is 2px, and red.6 is the palette\'s shade 6.',
    );
    expect(
      await styleOf(page, "Border from the theme", [
        "border-top-width",
        "border-top-style",
        "border-top-color",
      ]),
    ).toEqual({
      "border-top-width": "2px",
      "border-top-style": "solid",
      "border-top-color": await tokenAs(page, "color", "var(--osechi-color-red-6)"),
    });

    await caption(
      browser,
      component,
      'After: mt="-xs". The top margin is the xs spacing, negated.',
    );
    const spacing = await tokenAs(page, "margin-top", "var(--osechi-spacing-xs)");
    expect(await styleOf(page, "Negative spacing margin", ["margin-top"])).toEqual({
      "margin-top": `-${spacing}`,
    });

    await caption(browser, component, 'After: c="dimmed". The text takes the muted colour.');
    expect(await styleOf(page, "Dimmed text", ["color"])).toEqual({
      color: await tokenAs(page, "color", "var(--osechi-color-muted)"),
    });

    await caption(
      browser,
      component,
      'After: bd="solid error" and a calc() padding. The border has no width given, takes the error colour, and the sides are padded by 24px.',
    );
    expect(
      await styleOf(page, "Border with no width", [
        "border-top-style",
        "border-top-color",
        "padding-left",
      ]),
    ).toEqual({
      "border-top-style": "solid",
      "border-top-color": await tokenAs(page, "color", "var(--osechi-color-error)"),
      "padding-left": await tokenAs(page, "padding-left", "calc(10px * 2 + 4px)"),
    });
  });
});
