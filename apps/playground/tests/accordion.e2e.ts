import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator, Page } from "playwright";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import {
  accordionNames,
  accordionSection,
  accordionTestIds,
  accordionValues,
  accordionPanelOf,
  styledItems,
} from "#/src/sections/accordion-setups.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { located, test } from "#/tests/support/e2e-playground.ts";
import { computed } from "#/tests/support/playground.ts";
import { hydrationTimeout } from "#/tests/support/readiness.ts";
import type { Target } from "#/tests/support/targets.ts";

function sectionOf(page: Page): Locator {
  return page.locator(`section[aria-label="${accordionSection}"]`);
}

async function showTheSection(page: Page): Promise<Locator> {
  await page
    .getByRole("heading", { name: accordionNames.link, exact: true })
    .evaluate((node) => node.scrollIntoView({ block: "start" }));
  return sectionOf(page);
}

function modelled(section: Locator): Locator {
  return section.getByTestId(accordionTestIds.modelled);
}

function styled(section: Locator): Locator {
  return section.getByTestId(accordionTestIds.styled);
}

function controlOf(accordion: Locator, label: string): Locator {
  return accordion.getByRole("button", { name: label, exact: true });
}

function panelRoot(accordion: Locator, label: string): Locator {
  return accordion.getByText(accordionPanelOf(label), { exact: true }).locator("..");
}

function count(section: Locator, name: string): Promise<string | null> {
  return section.getByText(name).locator("output").textContent();
}

function heightOf(element: Locator): Promise<number> {
  return element.evaluate((node) => node.getBoundingClientRect().height);
}

describe("the Accordion section in a freshly hydrated page", () => {
  test("a press opens an item over its duration and closes it, calling its panel's handlers once per change", async ({
    hydrated,
  }) => {
    const section = await showTheSection(playwrightPage(hydrated));
    const accordion = modelled(section);
    const shipping = controlOf(accordion, "Shipping");
    const panel = panelRoot(accordion, "Shipping");

    expect(await computed(panel, "transition-duration")).toBe(
      `${accordionValues.duration / 1000}s`,
    );
    expect(await shipping.getAttribute("aria-expanded")).toBe("false");
    await shipping.click();
    expect(await shipping.getAttribute("aria-expanded")).toBe("true");
    const full = await panel.evaluate((node) => node.scrollHeight);
    await expect
      .poll(async () => {
        const now = await heightOf(panel);
        return now > 0 && now < full;
      })
      .toBe(true);
    await expect.poll(() => count(section, accordionNames.ended)).toBe("1");
    expect(await count(section, accordionNames.started)).toBe("1");
    await expect
      .poll(() => section.getByRole("region", { name: "Shipping" }).isVisible())
      .toBe(true);

    await shipping.click();
    expect(await shipping.getAttribute("aria-expanded")).toBe("false");
    await expect.poll(() => count(section, accordionNames.ended)).toBe("2");
    expect(await count(section, accordionNames.started)).toBe("2");
    await expect
      .poll(() => accordion.getByText(accordionPanelOf("Shipping"), { exact: true }).isVisible())
      .toBe(false);
  });

  test("Enter and Space on a focused control open and close its item, and one item opens at a time", async ({
    hydrated,
  }) => {
    const section = await showTheSection(playwrightPage(hydrated));
    const accordion = modelled(section);
    const shipping = controlOf(accordion, "Shipping");
    const returns = controlOf(accordion, "Returns");

    await shipping.focus();
    await hydrated.keyboard.press("Enter");
    await expect.poll(() => shipping.getAttribute("aria-expanded")).toBe("true");
    await hydrated.keyboard.press("ArrowDown");
    await expect.poll(() => returns.evaluate((node) => node === document.activeElement)).toBe(true);
    await hydrated.keyboard.press(" ");
    await expect.poll(() => returns.getAttribute("aria-expanded")).toBe("true");
    expect(await shipping.getAttribute("aria-expanded")).toBe("false");
    await expect
      .poll(() => accordion.getByText(accordionPanelOf("Returns"), { exact: true }).isVisible())
      .toBe(true);
    await expect
      .poll(() => accordion.getByText(accordionPanelOf("Shipping"), { exact: true }).isVisible())
      .toBe(false);
  });

  test("the disabled Warranty control takes no focus from the keys and opens nothing when pressed", async ({
    hydrated,
  }) => {
    const section = await showTheSection(playwrightPage(hydrated));
    const accordion = modelled(section);
    const warranty = controlOf(accordion, "Warranty");

    expect(await warranty.isDisabled()).toBe(true);
    await warranty.click({ force: true });
    expect(await warranty.getAttribute("aria-expanded")).toBe("false");
    await controlOf(accordion, "Shipping").focus();
    await hydrated.keyboard.press("End");
    await expect
      .poll(() =>
        controlOf(accordion, "Returns").evaluate((node) => node === document.activeElement),
      )
      .toBe(true);
  });

  test("the styled accordion follows the app's value, opens several items and unmounts a closed panel", async ({
    hydrated,
  }) => {
    const section = await showTheSection(playwrightPage(hydrated));
    const accordion = styled(section);
    const [sizes, colours] = styledItems;

    expect(await count(section, accordionNames.opened)).toBe(sizes.value);
    await expect
      .poll(() => accordion.getByText(sizes.panel, { exact: true }).isVisible())
      .toBe(true);
    expect(await accordion.getByRole("heading", { level: 4 }).allTextContents()).toEqual(
      styledItems.map(({ label }) => label),
    );

    await controlOf(accordion, colours.label).click();
    await expect
      .poll(() => count(section, accordionNames.opened))
      .toBe(`${sizes.value}, ${colours.value}`);
    await expect
      .poll(() => accordion.getByText(colours.panel, { exact: true }).isVisible())
      .toBe(true);
    await expect
      .poll(() => accordion.getByText(sizes.panel, { exact: true }).isVisible())
      .toBe(true);

    await controlOf(accordion, sizes.label).click();
    await expect.poll(() => count(section, accordionNames.opened)).toBe(colours.value);
    await expect.poll(() => accordion.getByText(sizes.panel, { exact: true }).count()).toBe(0);

    await controlOf(accordion, sizes.label).click();
    await expect
      .poll(() => count(section, accordionNames.opened))
      .toBe(`${colours.value}, ${sizes.value}`);
    await expect
      .poll(() => accordion.getByText(sizes.panel, { exact: true }).isVisible())
      .toBe(true);
  });

  test("the styled accordion separates its items and draws each chevron before its label", async ({
    hydrated,
  }) => {
    const section = await showTheSection(playwrightPage(hydrated));
    const accordion = styled(section);
    const items = accordion.locator(":scope > [data-variant]");

    expect(await items.evaluateAll((nodes) => nodes.map((node) => node.dataset.variant))).toEqual(
      styledItems.map(() => "separated"),
    );
    const [first, second] = await items.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect()),
    );
    expect(second.top - first.bottom, "the gap between two separated items").toBeGreaterThan(0);
    for (const { label } of styledItems) {
      const control = controlOf(accordion, label);
      const chevron = await control
        .locator('[aria-hidden="true"]')
        .first()
        .evaluate((node) => node.getBoundingClientRect().right);
      const text = await control
        .getByText(label, { exact: true })
        .evaluate((node) => node.getBoundingClientRect().left);
      expect(chevron, `${label}: the chevron ends before the label starts`).toBeLessThanOrEqual(
        text,
      );
    }
  });

  test("where the user asks for reduced motion, a panel opens and closes at once, and reports the end of each change", async ({
    hydrated,
  }) => {
    await hydrated.emulateMedia({ reducedMotion: "reduce" });
    await hydrated.reload();
    await hydrated
      .locator(`html[${hydratedMark}]`)
      .waitFor({ state: "attached", timeout: hydrationTimeout });
    const section = await showTheSection(playwrightPage(hydrated));
    const accordion = modelled(section);
    const shipping = controlOf(accordion, "Shipping");
    const panel = panelRoot(accordion, "Shipping");

    expect(await computed(panel, "transition-duration")).toBe("0s");
    await shipping.click();
    await expect
      .poll(() => accordion.getByText(accordionPanelOf("Shipping"), { exact: true }).isVisible(), {
        timeout: 200,
      })
      .toBe(true);
    await expect.poll(() => count(section, accordionNames.ended)).toBe("1");
    expect(await count(section, accordionNames.started)).toBe("1");
    await shipping.click();
    await expect
      .poll(() => accordion.getByText(accordionPanelOf("Shipping"), { exact: true }).isVisible(), {
        timeout: 200,
      })
      .toBe(false);
    await expect.poll(() => count(section, accordionNames.ended)).toBe("2");
    expect(await count(section, accordionNames.started)).toBe("2");
  });
});

const styledParts: Target = { role: "button", name: "Styled parts" };

describe("the Styles API's accordion in a freshly hydrated page", () => {
  test("styles on a part beats the library's style and the consumer's class on that part, closed and open", async ({
    expected,
    screen,
    styleOf,
  }) => {
    const control = located(screen, styledParts);
    const content = screen.getByText("Content of the styled parts");

    expect(await styleOf(styledParts, "background-color")).toBe(expected("partBackground"));
    expect(await styleOf(styledParts, "color")).toBe(expected("partText"));
    expect(await styleOf(styledParts, "outline-style")).toBe("solid");
    expect(await styleOf(styledParts, "cursor")).toBe("pointer");

    await control.click();
    await expect.poll(() => control.getAttribute("aria-expanded")).toBe("true");
    await expect.poll(() => content.isVisible()).toBe(true);
    expect(await styleOf(styledParts, "background-color")).toBe(expected("partBackground"));
    expect(await styleOf(styledParts, "color")).toBe(expected("partText"));
  });
});
