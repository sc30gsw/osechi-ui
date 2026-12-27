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
    await button(layerNames.save).click();
    await expect.poll(told).toBe("enters, covers, leaves, is gone");
    await caption(browser, component, "Cover: after. It told of each step as it came and went.");

    const cover = section.getByTitle(layerNames.overlay, { exact: true });
    const heights: string[] = [];
    for (const lifted of [false, true]) {
      if (lifted) await flip("Lift the cover");
      await page.evaluate(
        ([id, title]) => {
          const seen = document.documentElement;
          delete seen.dataset.coverHeight;
          const watch = new MutationObserver(() => {
            const root = document.querySelector(`[id="${id}"] [title="${title}"]`);
            if (root === null) return;
            seen.dataset.coverHeight = getComputedStyle(root).zIndex;
            watch.disconnect();
          });
          watch.observe(document.body, { childList: true, subtree: true });
        },
        [layerDetailsSectionId, layerNames.overlay] as const,
      );
      await button(layerNames.save).click();
      const seen = () => page.evaluate(() => document.documentElement.dataset.coverHeight);
      await expect.poll(seen).toBeDefined();
      heights.push((await seen()) ?? "");
      await expect.poll(told).toBe("enters, covers, leaves, is gone");
      expect(await cover.count()).toBe(0);
    }
    expect(heights).toEqual(["400", "500"]);

    const tag = section.getByText(layerNames.tag, { exact: true });
    const onTop = () =>
      tag.evaluate((node) => {
        const { x, y, width, height } = node.getBoundingClientRect();
        return (
          node.ownerDocument
            .elementFromPoint(x + width / 2, y + height / 2)
            ?.getAttribute("title") ?? ""
        );
      });
    await tag.evaluate((node) => node.scrollIntoView({ block: "center" }));
    expect(await onTop()).toBe("");
    await caption(browser, component, "Shade: the tag stands over it.");
    await flip("Lift the shade over the tag");
    await tag.evaluate((node) => node.scrollIntoView({ block: "center" }));
    await expect.poll(onTop).toBe(layerNames.shade);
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
    await flip("Show the slow note");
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
      .poll(() =>
        section.getByRole("status", { name: layerNames.named, exact: true }).textContent(),
      )
      .toBe(layerNames.trap);
    await flip("Trap the focus");
    await expect.poll(inTrap).toBe(true);
    for (const _ of [1, 2, 3]) await page.keyboard.press("Tab");
    expect(await inTrap()).toBe(true);
    await caption(browser, component, "Trap: Tab stays on the two answers.");
    await flip("Trap the focus");

    const quote = section.getByTitle(layerNames.quote, { exact: true });
    expect(await styleOf(quote, "direction")).toBe("rtl");
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).direction)).toBe(
      "ltr",
    );
    await caption(browser, component, "Direction: one line starts at the right.");

    const portal = inSection(page, layerNames.portal);
    expect(await portal.count()).toBe(0);
    await flip("Show the note");
    await expect.poll(() => portal.getByText(layerNames.note, { exact: true }).count()).toBe(1);
    expect(await styleOf(portal, "position")).toBe("fixed");
  });
});
