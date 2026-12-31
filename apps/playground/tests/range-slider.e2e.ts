import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { rangeSliderNames, rangeSliderSectionId } from "#/src/sections/range-slider-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/RangeSliderSection.tsx"));

const component = "RangeSlider";

const partsOf = (page: ReturnType<typeof playwrightPage>) => {
  const section = inSection(page, rangeSliderSectionId);
  const thumb = (name: string, at = 0) =>
    section.getByRole("slider", { name, exact: true }).nth(at);
  const textOf = (name: string) => () =>
    section.getByRole("status", { name, exact: true }).textContent();
  return {
    keys: page.keyboard,
    mouse: page.mouse,
    thumb,
    pairOf: (from: string, to: string) => async () =>
      Promise.all([thumb(from), thumb(to)].map((each) => each.getAttribute("aria-valuenow"))),
    middleOf: async (name: string) => {
      const box = await thumb(name).boundingBox();
      if (box === null) throw new Error(`${name} is not shown.`);
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    },
    told: textOf(rangeSliderNames.told),
    searched: textOf(rangeSliderNames.searched),
    search: section.getByRole("button", { name: rangeSliderNames.search, exact: true }),
    toggle: (name: string) => section.getByRole("button", { name, exact: true }),
  };
};

const { cheapest, dearest, opens, closes, rooms } = rangeSliderNames;

describe("the range slider on a freshly hydrated page", () => {
  test("a drag moves its thumb, pushes the other one along, and tells the app once at the release", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, rangeSliderSectionId, component);
    const { middleOf, mouse, pairOf, thumb, told } = partsOf(playwrightPage(hydrated));
    const prices = pairOf(cheapest, dearest);

    await caption(browser, component, "Before: ¥4000 to ¥12000.");
    const lower = await middleOf(cheapest);
    const upper = await middleOf(dearest);
    await mouse.move(lower.x, lower.y);
    await mouse.down();
    await mouse.move((lower.x + upper.x) / 2, lower.y, { steps: 6 });
    await expect.poll(prices).toEqual(["80", "120"]);
    await expect.poll(() => thumb(cheapest).textContent()).toBe("¥8000");
    expect(await told()).toBe("");
    await caption(browser, component, "During the drag: ¥8000, and the upper thumb stays.");
    await mouse.move(upper.x, lower.y, { steps: 6 });
    await expect.poll(prices).toEqual(["120", "140"]);
    await caption(browser, component, "Up to the upper thumb: it is pushed along, ¥2000 ahead.");
    await mouse.up();
    await expect.poll(told).toBe("Chosen: ¥12000 to ¥14000");
    await caption(browser, component, "After the release: the app is told once.");
  });

  test("the keys move the thumb that has the focus, and Home and End stop at the other one", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, rangeSliderSectionId, component);
    const { keys, pairOf, thumb } = partsOf(playwrightPage(hydrated));
    const prices = pairOf(cheapest, dearest);

    await thumb(cheapest).focus();
    await caption(
      browser,
      component,
      "Before: ¥4000 to ¥12000, with the focus on the lower thumb.",
    );
    await keys.press("ArrowRight");
    await expect.poll(prices).toEqual(["45", "120"]);
    await caption(browser, component, "After ArrowRight: ¥4500.");
    await keys.press("End");
    await expect.poll(prices).toEqual(["100", "120"]);
    await caption(browser, component, "After End: ¥10000, ¥2000 below the upper thumb.");
    await keys.press("Tab");
    await keys.press("PageUp");
    await expect.poll(prices).toEqual(["100", "140"]);
    await caption(browser, component, "After Tab and PageUp: the upper thumb is at ¥14000.");
  });

  test("the settings stop a thumb at the other one, fill the sides, and switch it off", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, rangeSliderSectionId, component);
    const { keys, middleOf, mouse, pairOf, thumb, toggle } = partsOf(playwrightPage(hydrated));
    const prices = pairOf(cheapest, dearest);

    await toggle("pushOnOverlap").click();
    const lower = await middleOf(cheapest);
    const upper = await middleOf(dearest);
    await mouse.move(lower.x, lower.y);
    await mouse.down();
    await mouse.move(upper.x + 20, lower.y, { steps: 6 });
    await mouse.up();
    await expect.poll(prices).toEqual(["100", "120"]);
    await caption(
      browser,
      component,
      "Without pushOnOverlap: it stops ¥2000 below the upper thumb.",
    );

    await toggle("inverted").click();
    await caption(browser, component, "Inverted: the bar fills the two sides.");
    await toggle("inverted").click();

    await toggle("disabled").click();
    await expect.poll(() => thumb(dearest).getAttribute("aria-disabled")).toBe("true");
    const off = await middleOf(dearest);
    await mouse.move(off.x, off.y);
    await mouse.down();
    await mouse.move(off.x + 60, off.y, { steps: 4 });
    await mouse.up();
    expect(await prices()).toEqual(["100", "120"]);
    await caption(browser, component, "Disabled: a drag moves nothing.");

    const hours = pairOf(opens, closes);
    await thumb(opens).focus();
    await keys.press("ArrowRight");
    await expect.poll(hours).toEqual(["12", "15"]);
    await caption(browser, component, "With restrictToMarks: from noon, and until the next mark.");
  });

  test("two thumbs on one value come apart either way, and the form gets both values", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, rangeSliderSectionId, component);
    const { mouse, search, searched, thumb } = partsOf(playwrightPage(hydrated));
    const both = async () =>
      Promise.all([0, 1].map((at) => thumb(rooms, at).getAttribute("aria-valuenow")));

    await thumb(rooms, 1).scrollIntoViewIfNeeded();
    const box = await thumb(rooms, 1).boundingBox();
    if (box === null) throw new Error("The rooms are not shown.");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await expect.poll(both).toEqual(["40", "40"]);
    await caption(browser, component, "Before: both thumbs are on 40 square metres.");
    await mouse.move(x, y);
    await mouse.down();
    await mouse.move(x + 145, y, { steps: 8 });
    await mouse.up();
    await expect.poll(both).toEqual(["40", "80"]);
    await caption(browser, component, "A drag to the right takes the upper thumb.");
    await search.click();
    await expect.poll(searched).toBe('Searched: {"rooms_from":"2","rooms_to":"4"}');
    await caption(browser, component, "The form has the rooms, not the square metres.");
  });
});
