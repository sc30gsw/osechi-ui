import { describe, expect, inject, test } from "vite-plus/test";
import {
  accordionNames,
  accordionSection,
  accordionTestIds,
  accordionValues,
  modelledAccordion,
  panelOf,
  styledItems,
} from "#/src/sections/accordion-setups.ts";
import { inEveryEngine, openPage, scriptModes } from "#/tests/support/playground.ts";

const url = inject("playgroundUrl");

inEveryEngine((browser) => {
  describe.each(scriptModes)("the Accordion section, with scripts %s", (_, scripts) => {
    test("the modelled accordion starts with every item closed, the styled one with the app's value open, and the section has its link", async () => {
      const { page, close } = await openPage(browser(), url, { javaScriptEnabled: scripts });
      try {
        const section = page.locator(`section[aria-label="${accordionSection}"]`);
        const modelled = section.getByTestId(accordionTestIds.modelled);
        const styled = section.getByTestId(accordionTestIds.styled);
        expect(
          await modelled
            .getByRole("button")
            .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-expanded"))),
        ).toEqual(modelledAccordion.items.map(() => "false"));
        for (const { label } of modelledAccordion.items) {
          expect(await modelled.getByText(panelOf(label), { exact: true }).isVisible(), label).toBe(
            false,
          );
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
});
