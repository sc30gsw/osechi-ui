import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { firstWater, sliderNames, sliderSectionId } from "#/src/sections/slider-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/SliderSection.tsx"));

const component = "Slider";

const partsOf = (page: ReturnType<typeof playwrightPage>) => {
  const section = inSection(page, sliderSectionId);
  const slider = (name: string) => section.getByRole("slider", { name, exact: true });
  const textOf = (name: string) => () =>
    section.getByRole("status", { name, exact: true }).textContent();
  const valueOf = (name: string) => () => slider(name).getAttribute("aria-valuenow");
  const middleOf = async (name: string) => {
    const box = await slider(name).boundingBox();
    if (box === null) throw new Error(`${name} is not shown.`);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  return {
    keys: page.keyboard,
    mouse: page.mouse,
    slider,
    valueOf,
    middleOf,
    told: textOf(sliderNames.told),
    ordered: textOf(sliderNames.ordered),
    order: section.getByRole("button", { name: sliderNames.order, exact: true }),
    toggle: (name: string) => section.getByRole("button", { name, exact: true }),
  };
};

describe("the slider on a freshly hydrated page", () => {
  test("a drag moves the thumb with its label, stops where the reach ends, and tells the app once at the release", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sliderSectionId, component);
    const { middleOf, mouse, slider, told, valueOf } = partsOf(playwrightPage(hydrated));
    const water = slider(sliderNames.water);
    const now = valueOf(sliderNames.water);

    await caption(browser, component, "Before: 80 °C, and no label.");
    const { x, y } = await middleOf(sliderNames.water);
    await mouse.move(x, y);
    await mouse.down();
    await mouse.move(x - 60, y, { steps: 6 });
    await expect.poll(now).toBe("70");
    await expect.poll(() => water.textContent()).toBe("70 °C");
    expect(await told()).toBe("");
    await caption(browser, component, "During the drag: 70 °C, on the label too.");
    await mouse.move(x + 600, y, { steps: 6 });
    await expect.poll(now).toBe("98");
    await caption(browser, component, "Past the end: it stops at 98 °C, the most it reaches.");
    await mouse.up();
    await expect.poll(told).toBe("Chosen: 98 °C");
    await caption(browser, component, "After the release: the app is told once.");
  });

  test("a drag to either end stops at exactly the least and the most, also when precision has no place for their decimals", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sliderSectionId, component);
    const { middleOf, mouse, slider, valueOf } = partsOf(playwrightPage(hydrated));
    const pot = slider(sliderNames.pot);
    const now = valueOf(sliderNames.pot);
    const still = { image: "slider-exact-ends", parts: [pot, pot.locator(".osechi-Slider-label")] };

    await pot.evaluate((element) => element.scrollIntoView({ block: "center" }));
    await caption(
      browser,
      component,
      "端までドラッグする前：つまみは 0.5 L と 3.4 L の間の 2 L にある。",
      still,
    );
    const { x, y } = await middleOf(sliderNames.pot);
    await mouse.move(x, y);
    await mouse.down();
    await mouse.move(x - 600, y, { steps: 6 });
    await expect.poll(now).toBe("0.5");
    await caption(
      browser,
      component,
      "左の端までドラッグした後：つまみは端に着き、最小値の 0.5 L を示す。",
      still,
    );
    await mouse.move(x + 600, y, { steps: 6 });
    await expect.poll(now).toBe("3.4");
    await caption(
      browser,
      component,
      "右の端までドラッグした後：つまみは端に着き、最大値の 3.4 L を示す。",
      still,
    );
    await mouse.up();
    expect(await pot.textContent()).toBe("3.4 L");
  });

  test("the keys move the thumb by a step, ten steps and to either end", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sliderSectionId, component);
    const { keys, slider, valueOf } = partsOf(playwrightPage(hydrated));
    const now = valueOf(sliderNames.strength);

    await slider(sliderNames.strength).focus();
    await caption(browser, component, "Before: the strength is 40.");
    await keys.press("ArrowUp");
    await expect.poll(now).toBe("41");
    await caption(browser, component, "After ArrowUp: 41.");
    await keys.press("PageUp");
    await expect.poll(now).toBe("51");
    await caption(browser, component, "After PageUp: 51.");
    await keys.press("Home");
    await expect.poll(now).toBe("0");
    await caption(browser, component, "After Home: 0.");
    await keys.press("End");
    await expect.poll(now).toBe("100");
    await caption(browser, component, "After End: 100.");
  });

  test("the settings hold it to its marks, fill the other side, and switch it off", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sliderSectionId, component);
    const { keys, middleOf, mouse, slider, toggle, valueOf } = partsOf(playwrightPage(hydrated));
    const water = slider(sliderNames.water);
    const now = valueOf(sliderNames.water);

    await toggle("restrictToMarks").click();
    await water.focus();
    await caption(browser, component, "With restrictToMarks: 80 °C, on Sencha.");
    await keys.press("ArrowRight");
    await expect.poll(now).toBe("95");
    await caption(browser, component, "After ArrowRight: 95 °C, on Hojicha.");
    await keys.press("ArrowLeft");
    await expect.poll(now).toBe(String(firstWater));
    await toggle("restrictToMarks").click();

    await caption(browser, component, "Before: the bar fills the side before the thumb.");
    await toggle("inverted").click();
    await caption(browser, component, "Inverted: the bar fills the other side.");
    await toggle("inverted").click();

    await toggle("disabled").click();
    await expect.poll(() => water.getAttribute("aria-disabled")).toBe("true");
    const { x, y } = await middleOf(sliderNames.water);
    await mouse.move(x, y);
    await mouse.down();
    await mouse.move(x - 80, y, { steps: 4 });
    await mouse.up();
    expect(await now()).toBe(String(firstWater));
    await caption(browser, component, "Disabled: a drag moves nothing.");
  });

  test("the thin look keeps the value, and a drag and a key move its thumb", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sliderSectionId, component);
    const { keys, middleOf, mouse, slider, toggle, valueOf } = partsOf(playwrightPage(hydrated));
    const now = valueOf(sliderNames.water);
    const look = { image: "look", parts: [slider(sliderNames.water)] };

    await caption(browser, component, "切り替える前：太い見た目で、80 °C。", look);
    await toggle(sliderNames.thin).click();
    await expect
      .poll(async () => {
        const box = await slider(sliderNames.water).boundingBox();
        return box === null ? undefined : box.width / box.height;
      })
      .toBeCloseTo(1);
    expect(await now()).toBe(String(firstWater));
    await caption(browser, component, "切り替えた後：細い線と丸いつまみで、80 °C のまま。", look);

    const { x, y } = await middleOf(sliderNames.water);
    await mouse.move(x, y);
    await mouse.down();
    await mouse.move(x - 60, y, { steps: 6 });
    await expect.poll(now).toBe("70");
    await caption(browser, component, "ドラッグの途中：70 °C。つまみのまわりが光る。", look);
    await mouse.up();
    await keys.press("ArrowRight");
    await expect.poll(now).toBe("75");
    await caption(browser, component, "→ を押した後：75 °C。", look);
  });

  test("a scaled value is what the label, assistive technology and the form get", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sliderSectionId, component);
    const { keys, order, ordered, slider } = partsOf(playwrightPage(hydrated));
    const tin = slider(sliderNames.tin);

    await tin.focus();
    await expect.poll(() => tin.getAttribute("aria-valuetext")).toBe("50 g");
    await caption(browser, component, "Before: the label names the tin of 50 g.");
    await keys.press("ArrowRight");
    await keys.press("ArrowRight");
    await expect.poll(() => tin.textContent()).toBe("200 g");
    await caption(browser, component, "After two steps: 200 g, twice the tea at each.");
    await order.click();
    await expect.poll(ordered).toBe('Ordered: {"tin":"200"}');
    await caption(browser, component, "After the order: the form has the weight.");
  });
});
