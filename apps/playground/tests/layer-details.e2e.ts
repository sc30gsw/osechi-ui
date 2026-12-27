import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  type layerDetails,
  layerDetailsSectionId,
  layerNames,
} from "#/src/sections/layer-details-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { styleOf } from "#/tests/support/style-of.ts";

const test = base.extend(showsOnly("../src/sections/LayerDetailsSection.tsx"));

describe("the details of the layers of the playground", () => {
  test("a cover tells each step of its way, and the cover and a shade take a place in the stack", async ({
    browser,
    hydrated,
  }) => {
    const component = "LoadingOverlay and Overlay";
    await focusOn(browser, layerDetailsSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, layerDetailsSectionId);
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const flip = (name: (typeof layerDetails)[number]) => button(name).click();
    const told = () =>
      section.getByRole("status", { name: "The cover", exact: true }).textContent();

    await caption(browser, component, "Cover: before. Nothing covers the button.");
    const cover = section.getByTitle(layerNames.overlay, { exact: true });
    const stamp = section.getByText(layerNames.stamp, { exact: true });
    const over = (part: typeof cover) =>
      part.evaluate((node) => {
        node.scrollIntoView({ block: "center" });
        const { x, y, width, height } = node.getBoundingClientRect();
        const top = node.ownerDocument.elementFromPoint(x + width / 2, y + height / 2);
        return top === node ? "itself" : top?.closest("[title]")?.getAttribute("title");
      });
    for (const lifted of [false, true]) {
      if (lifted) await flip("Lift the cover");
      await button(layerNames.save).click();
      await expect.poll(told).toBe("enters, covers");
      expect(await over(stamp)).toBe(lifted ? layerNames.overlay : "itself");
      await caption(
        browser,
        component,
        lifted ? "Cover: lifted over the stamp." : "Cover: the stamp stands over it.",
      );
      await button(layerNames.finish).click();
      await expect.poll(told).toBe("enters, covers, leaves, is gone");
      expect(await cover.count()).toBe(0);
    }
    await caption(browser, component, "Cover: after. It told of each step as it came and went.");

    const tag = section.getByText(layerNames.tag, { exact: true });
    expect(await over(tag)).toBe("itself");
    await caption(browser, component, "Shade: the tag stands over it.");
    await flip("Lift the shade over the tag");
    await expect.poll(() => over(tag)).toBe(layerNames.shade);
    await caption(browser, component, "Shade: it covers the tag too.");
  });

  test("a note waits before it fades in and stays in the page or leaves it, a trap gives its element, a line takes a direction of its own and a portal's node takes a style", async ({
    browser,
    hydrated,
  }) => {
    const component = "Transition, FocusTrap, DirectionProvider and Portal";
    await focusOn(browser, layerDetailsSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, layerDetailsSectionId);
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const flip = (name: (typeof layerDetails)[number]) => button(name).click();
    const note = section.getByTitle(layerNames.fade, { exact: true });

    expect(await note.count()).toBe(1);
    expect(await note.isVisible()).toBe(false);
    await caption(browser, component, "Slow note: before. It is in the page and hidden.");
    const waited = await note.evaluate(
      (node, name) =>
        new Promise<number>((resolve) => {
          const page = node.ownerDocument;
          const press = [...page.querySelectorAll("button")].find(
            (each) => each.textContent === name,
          );
          const start = performance.now();
          const look = () => {
            const shown = page.querySelector(`[title="${node.getAttribute("title")}"]`);
            if (shown?.checkVisibility() === true) resolve(performance.now() - start);
            else requestAnimationFrame(look);
          };
          press?.click();
          look();
        }),
      "Show the slow note" satisfies (typeof layerDetails)[number],
    );
    expect(waited).toBeGreaterThan(300);
    await expect.poll(() => styleOf(note, "transition-timing-function")).toContain("linear");
    await expect.poll(() => styleOf(note, "opacity")).toBe("1");
    expect(await note.isVisible()).toBe(true);
    await caption(browser, component, "Slow note: after. It waited, then faded in at one speed.");
    await flip("Show the slow note");
    await expect.poll(() => note.isVisible()).toBe(false);
    expect(await note.count()).toBe(1);
    await flip("Take the slow note off the page");
    await expect.poll(() => note.count()).toBe(0);

    const trap = section.getByRole("group", { name: layerNames.trap, exact: true });
    const inTrap = () => trap.evaluate((node) => node.contains(node.ownerDocument.activeElement));
    await expect
      .poll(() => section.getByRole("status", { name: layerNames.held, exact: true }).textContent())
      .toBe(layerNames.trap);
    await flip("Trap the focus");
    await expect.poll(inTrap).toBe(true);
    for (const _ of [1, 2, 3]) await page.keyboard.press("Tab");
    expect(await inTrap()).toBe(true);
    await caption(browser, component, "Trap: Tab stays on the two answers.");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect.poll(inTrap).toBe(false);
    await caption(browser, component, "Trap: an answer lets the focus go.");

    const quote = section.getByTitle(layerNames.quote, { exact: true });
    expect(await styleOf(quote, "direction")).toBe("rtl");
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          document.documentElement.dir = "ltr";
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        }),
    );
    expect(await styleOf(quote, "direction")).toBe("rtl");
    await caption(browser, component, "Direction: one line starts at the right.");

    const portal = inSection(page, layerNames.portal);
    expect(await portal.count()).toBe(0);
    await flip("Show the note");
    await expect.poll(() => portal.getByText(layerNames.note, { exact: true }).count()).toBe(1);
    expect(await styleOf(portal, "position")).toBe("fixed");
  });
});
