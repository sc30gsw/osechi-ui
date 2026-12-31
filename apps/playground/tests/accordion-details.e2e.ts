import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator } from "playwright";
import {
  type accordionDetails,
  accordionDetailsNames,
  accordionDetailsSectionId,
} from "#/src/sections/accordion-details-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/AccordionDetailsSection.tsx"));

describe("the details of an accordion of the playground", () => {
  test("the chevrons take a size, a width and no turn, the items take their corners, an icon stands beside a label, and each closed panel is kept, hidden or gone", async ({
    browser,
    hydrated,
  }) => {
    const component = "Accordion details";
    await focusOn(browser, accordionDetailsSectionId, component);
    const section = inSection(playwrightPage(hydrated), accordionDetailsSectionId);
    const control = (name: string) => section.getByRole("button", { name });
    const flip = (name: (typeof accordionDetails)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    const delivery = control(accordionDetailsNames.delivery);
    const returns = control(accordionDetailsNames.returns);
    const gifts = control(accordionDetailsNames.gifts);
    const drawing = (of: Locator) => of.locator("svg").first();
    const width = async (part: Locator) => (await part.boundingBox())?.width ?? 0;
    const room = async () => {
      const [chevron, whole] = await Promise.all([
        drawing(gifts).boundingBox(),
        gifts.boundingBox(),
      ]);
      if (chevron === null || whole === null) throw new Error("the control is not on the page.");
      return whole.x + whole.width - (chevron.x + chevron.width / 2);
    };
    const turn = () =>
      drawing(gifts).evaluate((node) => {
        const turned = (each: Element | null): string =>
          each === null || each.tagName === "BUTTON"
            ? "still"
            : getComputedStyle(each).rotate !== "none" ||
                !["none", "matrix(1, 0, 0, 1, 0, 0)"].includes(getComputedStyle(each).transform)
              ? "turned"
              : turned(each.parentElement);
        return turned(node);
      });

    expect(
      await delivery.getByRole("img", { name: accordionDetailsNames.icon, exact: true }).count(),
    ).toBe(1);
    expect(await width(drawing(returns))).toBeGreaterThan(await width(drawing(gifts)));
    await caption(browser, component, "Chevron: before. The second has a larger one of its own.");
    const small = await width(drawing(gifts));
    await flip("Enlarge the chevrons");
    await expect.poll(() => width(drawing(gifts))).toBeGreaterThan(small);
    await caption(browser, component, "Chevron: after. The two default ones are larger.");
    const narrow = await room();
    await flip("Give the chevrons more room");
    await expect.poll(room).toBeGreaterThan(narrow);
    await caption(browser, component, "Chevron: it stands further from the edge.");

    expect(await turn()).toBe("still");
    await gifts.click();
    await expect.poll(turn).toBe("turned");
    await caption(browser, component, "Turn: the chevron of the open item points up.");
    await flip("Hold the chevrons still");
    await expect.poll(turn).toBe("still");
    await caption(browser, component, "Turn: the item is open, and the chevron points down.");

    const corner = () =>
      delivery.evaluate((node) => {
        const corners: string[] = [];
        for (let each: Element | null = node; each !== null; each = each.parentElement) {
          if (each.id !== "" && each.tagName === "SECTION") break;
          corners.push(getComputedStyle(each).borderTopLeftRadius);
        }
        return corners.some((radius) => radius !== "0px");
      });
    expect(await corner()).toBe(true);
    await flip("Square the corners");
    await expect.poll(corner).toBe(false);
    await caption(browser, component, "Corners: the items are square.");

    const text = section.getByText("The box comes on the last day of the year.", { exact: true });
    const wrapping = section.getByText("We wrap it in cloth.", { exact: true });
    const once = section.getByText("This text is on the page only while it is open.", {
      exact: true,
    });
    const hiddenBy = (part: Locator) =>
      part.evaluate((node) => {
        for (let each: Element | null = node; each !== null; each = each.parentElement) {
          if (each instanceof HTMLElement && each.style.display === "none") return "display";
          if (each.hasAttribute("hidden")) return "hidden";
        }
        return "shown";
      });
    await returns.click();
    await expect.poll(() => once.isVisible()).toBe(true);
    expect(await text.count()).toBe(1);
    await expect.poll(() => hiddenBy(text)).toBe("hidden");
    await expect.poll(() => hiddenBy(wrapping)).toBe("display");
    await delivery.click();
    await expect.poll(() => once.count()).toBe(0);
    await caption(browser, component, "Closed: the second text is gone, the others are kept.");
    await gifts.click();
    await flip("Hide the kept panels with display none");
    await expect.poll(() => hiddenBy(text)).toBe("display");
  });
});
