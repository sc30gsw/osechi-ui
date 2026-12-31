import { describe, expect, inject, test } from "vite-plus/test";
import {
  accordionNames,
  accordionSection,
  accordionTestIds,
  accordionValues,
  modelledAccordion,
  keptAccordion,
  accordionPanelOf,
  styledItems,
} from "#/src/sections/accordion-setups.ts";
import { computed, inEveryEngine, openPage, scriptModes } from "#/tests/support/playground.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(
  inject("playgroundUrl"),
  "../src/sections/AccordionSection.tsx",
  "../src/sections/StylesApiSection.tsx",
);

inEveryEngine((browser) => {
  describe.each(scriptModes)("the Accordion section, with scripts %s", (_, scripts) => {
    test("the modelled and kept accordions start with every item closed, the styled one with the app's value open, and the section has its link", async () => {
      const { page, close } = await openPage(browser(), url, { javaScriptEnabled: scripts });
      try {
        const section = page.locator(`section[aria-label="${accordionSection}"]`);
        const modelled = section.getByTestId(accordionTestIds.modelled);
        const kept = section.getByTestId(accordionTestIds.kept);
        const styled = section.getByTestId(accordionTestIds.styled);
        expect(
          await modelled
            .getByRole("button")
            .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-expanded"))),
        ).toEqual(modelledAccordion.items.map(() => "false"));
        expect(
          await kept
            .getByRole("button")
            .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-expanded"))),
        ).toEqual(keptAccordion.items.map(() => "false"));
        for (const { label } of modelledAccordion.items) {
          expect(
            await modelled.getByText(accordionPanelOf(label), { exact: true }).isVisible(),
            label,
          ).toBe(false);
        }
        for (const { label } of keptAccordion.items) {
          expect(
            await kept.getByText(accordionPanelOf(label), { exact: true }).isVisible(),
            label,
          ).toBe(false);
        }
        const [sizes, ...closed] = styledItems;
        expect(await styled.getByText(sizes.panel, { exact: true }).isVisible()).toBe(true);
        for (const { panel } of closed) {
          expect(await styled.getByText(panel, { exact: true }).count(), panel).toBe(0);
        }
        expect(await section.getByText(accordionNames.opened).locator("output").textContent()).toBe(
          sizes.value,
        );
        expect(await page.locator(accordionValues.href).count()).toBe(1);
      } finally {
        await close();
      }
    });
  });

  test("scripts off: a part's styles beat the library and the consumer's class on an Accordion's control", async () => {
    const { page, expected, close } = await openPage(browser(), url, { javaScriptEnabled: false });
    try {
      const control = page.getByRole("button", { name: "Styled parts", exact: true });
      expect(
        await computed(control, "background-color"),
        "styles.control beats both the .danger class that classes.control names and the library's background",
      ).toBe(expected("partBackground"));
      expect(
        await computed(control, "color"),
        "styles.control beats the library's text colour",
      ).toBe(expected("partText"));
      expect(
        await computed(control, "outline-style"),
        "the .outlined class that classes.control names still applies",
      ).toBe("solid");
      expect(await computed(control, "cursor"), "the library's cursor stays").toBe("pointer");
    } finally {
      await close();
    }
  });
});
