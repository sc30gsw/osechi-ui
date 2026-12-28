import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator } from "playwright";
import {
  accordionNames,
  accordionPanelOf,
  accordionTestIds,
  accordionValues,
} from "#/src/sections/accordion-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { computed } from "#/tests/support/playground.ts";

const test = base.extend(showsOnly("../src/sections/AccordionSection.tsx"));

const component = accordionNames.link;
const sectionId = accordionValues.href.slice(1);

async function centred(accordion: Locator): Promise<Locator> {
  await accordion.evaluate((node) => node.scrollIntoView({ block: "center" }));
  return accordion;
}

function chevrons(accordion: Locator): Promise<number> {
  return accordion.locator("svg").count();
}

describe("the Accordion contracts a visitor can see", () => {
  test("a press on a control whose panel holds no content while closed grows the panel to its content's height over its duration", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const kept = await centred(section.getByTestId(accordionTestIds.kept));
    const panel = kept.getByRole("region", { name: "Postage", exact: true, includeHidden: true });

    await caption(
      browser,
      component,
      `Before: "${accordionNames.kept}" has keepMounted={false}. Postage is closed and its panel holds no content.`,
    );
    expect(await panel.evaluate((node) => node.childElementCount)).toBe(0);

    await kept.getByRole("button", { name: "Postage", exact: true }).click();
    await expect
      .poll(() =>
        panel.evaluate((node) => {
          const now = node.getBoundingClientRect().height;
          return now > 0 && now < node.scrollHeight;
        }),
      )
      .toBe(true);
    await expect.poll(() => panel.evaluate((node) => node.getAnimations().length)).toBe(0);
    expect(await panel.evaluate((node) => node.clientHeight === node.scrollHeight)).toBe(true);
    expect(await kept.getByText(accordionPanelOf("Postage"), { exact: true }).isVisible()).toBe(
      true,
    );
    await caption(
      browser,
      component,
      "After: a press on Postage mounted the content, and the panel grew to its height over 400ms.",
    );
  });

  test("unstyled takes the look off the items, the controls and the panels, and a null chevron draws none", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const styled = await centred(section.getByTestId(accordionTestIds.styled));

    await caption(
      browser,
      component,
      `Before: "${accordionNames.styled}" has the library's look, and each control draws a chevron.`,
    );
    expect(await chevrons(styled)).toBe(3);
    expect(await computed(styled.getByRole("button").first(), "display")).toBe("flex");

    const bare = await centred(section.getByTestId(accordionTestIds.bare));
    await caption(
      browser,
      component,
      `After: "${accordionNames.bare}" is given unstyled and chevron={null}. Its controls look like the browser's own buttons.`,
    );
    expect(await chevrons(bare)).toBe(0);
    expect(await computed(bare.getByRole("button").first(), "display")).toBe("inline-block");

    await bare.getByRole("button", { name: "Card", exact: true }).click();
    await expect
      .poll(() => bare.getByText("A card with your own words.", { exact: true }).isVisible())
      .toBe(true);
    await expect
      .poll(() => bare.getByText("Paper made from old boxes.", { exact: true }).isVisible())
      .toBe(false);
    await caption(
      browser,
      component,
      "After a press on Card: it still opens Card and closes Gift wrap.",
    );
  });

  test("a panel of an unstyled accordion still grows and shrinks over its duration", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const bare = await centred(section.getByTestId(accordionTestIds.bare));
    const panel = bare.getByRole("region", { name: "Card", exact: true, includeHidden: true });
    const card = bare.getByRole("button", { name: "Card", exact: true });
    const partway = () =>
      panel.evaluate((node) => {
        const now = node.getBoundingClientRect().height;
        return now > 0 && now < node.scrollHeight;
      });

    await caption(
      browser,
      component,
      `Before: "${accordionNames.bare}" is given unstyled and transitionDuration={400}. Card is closed.`,
    );
    expect(await panel.isVisible()).toBe(false);
    await card.click();
    await expect.poll(partway).toBe(true);
    await expect.poll(() => panel.evaluate((node) => node.getAnimations().length)).toBe(0);
    expect(await panel.evaluate((node) => node.clientHeight === node.scrollHeight)).toBe(true);
    await caption(
      browser,
      component,
      "After a press on Card: its panel grew to its content's height over 400ms.",
    );

    await bare.getByRole("button", { name: "Gift wrap", exact: true }).click();
    await expect.poll(partway).toBe(true);
    await expect.poll(() => panel.isVisible()).toBe(false);
    await caption(
      browser,
      component,
      "After a press on Gift wrap: Card's panel shrank over 400ms and is hidden.",
    );
  });
});
