import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { accordionSection, accordionValues } from "#/src/sections/accordion-setups.ts";
import { tabsLooksValues } from "#/src/sections/tabs-looks-setups.ts";
import { unstyledButtonSectionId } from "#/src/sections/unstyled-button-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(
  showsOnly(
    "../src/sections/UnstyledButtonSection.tsx",
    "../src/sections/ButtonStatesSection.tsx",
    "../src/sections/IconButtonSection.tsx",
    "../src/sections/ToggleSection.tsx",
    "../src/sections/CloseButtonSection.tsx",
    "../src/sections/InputSection.tsx",
    "../src/sections/AccordionSection.tsx",
    "../src/sections/TabsLooksSection.tsx",
    "../src/sections/ScrollAreaSection.tsx",
  ),
);

type Ring = {
  readonly component: string;
  readonly part: string;
  readonly section: string;
  readonly offset: string;
  readonly aroundItsChild?: true;
  readonly without?: string;
};

const rings: readonly Ring[] = [
  { component: "UnstyledButton", part: "root", section: unstyledButtonSectionId, offset: "2px" },
  { component: "Button", part: "root", section: "button-states", offset: "2px" },
  { component: "IconButton", part: "root", section: "icon-button", offset: "2px" },
  { component: "Toggle", part: "root", section: "toggle", offset: "2px" },
  { component: "CloseButton", part: "root", section: "close-button", offset: "2px" },
  {
    component: "Input",
    part: "input",
    section: "input",
    offset: "-1px",
    without: "[data-error], [data-success]",
  },
  {
    component: accordionSection,
    part: "control",
    section: accordionValues.href.slice(1),
    offset: "-2px",
  },
  { component: "Tabs", part: "tab", section: tabsLooksValues.href.slice(1), offset: "2px" },
  { component: "TabsPanel", part: "root", section: tabsLooksValues.href.slice(1), offset: "2px" },
  {
    component: "ScrollArea",
    part: "root",
    section: "scroll-area",
    offset: "-2px",
    aroundItsChild: true,
  },
];

const mostStops = 5;

describe("the focus ring", () => {
  for (const { component, part, section, offset, aroundItsChild, without } of rings) {
    const [focus, drawnBy] = aroundItsChild ? [":has(> :focus)", "::after"] : [":focus", null];
    test(`Tab moves focus into ${component} and draws the 2px ring of the primary colour at ${offset}`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, section, component);
      const page = playwrightPage(hydrated);
      const plain = without === undefined ? "" : `:not(${without})`;
      const first = inSection(page, section)
        .locator(`.osechi-${component}-${part}${plain}`)
        .first();
      const isFocused = () =>
        first.evaluate((element, selector) => element.matches(selector), focus);
      const ring = () =>
        first.evaluate((element, pseudo) => {
          const probe = document.createElement("i");
          probe.style.color = "var(--osechi-color-primary-6)";
          element.parentElement?.append(probe);
          const primary = getComputedStyle(probe).color;
          probe.remove();
          const { outlineStyle, outlineWidth, outlineOffset, outlineColor } = getComputedStyle(
            element,
            pseudo,
          );
          return { outlineStyle, outlineWidth, outlineOffset, primary: outlineColor === primary };
        }, drawnBy);

      await caption(browser, component, "Before: nothing has focus, and no ring is drawn.");
      const { outlineStyle, outlineWidth } = await ring();
      expect(outlineStyle === "none" || outlineWidth === "0px").toBe(true);

      for (let stop = 0; stop < mostStops && !(await isFocused()); stop += 1) {
        await page.keyboard.press("Tab");
      }
      expect(await isFocused()).toBe(true);
      await caption(
        browser,
        component,
        `After: Tab moved focus here. The ring's offset is ${offset}.`,
      );
      await expect.poll(ring).toEqual({
        outlineStyle: "solid",
        outlineWidth: "2px",
        outlineOffset: offset,
        primary: true,
      });
    });
  }
});
