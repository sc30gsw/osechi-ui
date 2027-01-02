import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type config from "../../../../e2e.dev.config.ts";
import { angleSliderNames, angleSliderSectionId } from "#/src/sections/angle-slider-setups.ts";
import { colorSliderNames, colorSlidersSectionId } from "#/src/sections/color-sliders-setups.ts";
import { rangeSliderNames, rangeSliderSectionId } from "#/src/sections/range-slider-setups.ts";
import { sliderNames, sliderSectionId } from "#/src/sections/slider-setups.ts";
import { asks } from "#/tests/support/ask-agent.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as playgroundTest } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const base = playgroundTest.extend<{}, {}, typeof config>({});
const test = base.extend(
  showsOnly(
    "../../src/sections/AngleSliderSection.tsx",
    "../../src/sections/ColorSlidersSection.tsx",
    "../../src/sections/CompareSliderSection.tsx",
    "../../src/sections/RangeSliderSection.tsx",
    "../../src/sections/SliderSection.tsx",
  ),
);

describe("an agent on the development playground", () => {
  test("moves a Slider, and is told that a value between two steps did not go in", async ({
    browser,
    hydrated,
  }) => {
    const component = "Slider";
    await focusOn(browser, sliderSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sliderSectionId);
    const water = section.getByRole("slider", { name: sliderNames.water, exact: true });
    const told = section.getByRole("status", { name: sliderNames.told, exact: true });
    const moved = { image: "agent-moves-slider", parts: [water, told] };
    await caption(browser, component, "エージェントに頼む前：80 °C。", moved);
    expect(await asks(page, sliderNames.water, 95)).toEqual({ ok: true, value: "95" });
    expect(await told.textContent()).toBe("Chosen: 95 °C");
    await settled(page);
    await caption(browser, component, "95 を頼んだ後：動き、アプリに届いた。", moved);

    const between = { image: "agent-asks-between-steps", parts: [water, told] };
    await caption(browser, component, "5 きざみの目盛りにない 72 を頼む前：95 °C。", between);
    expect(await asks(page, sliderNames.water, 72)).toEqual({ ok: false, value: "95" });
    await caption(browser, component, "頼んだ後：変わらず、失敗と伝わる。", between);
  });

  test("moves one thumb of a RangeSlider", async ({ browser, hydrated }) => {
    const component = "RangeSlider";
    await focusOn(browser, rangeSliderSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, rangeSliderSectionId);
    const dearest = section.getByRole("slider", { name: rangeSliderNames.dearest, exact: true });
    const told = section.getByRole("status", { name: rangeSliderNames.told, exact: true });
    const moved = { image: "agent-moves-range", parts: [dearest, told] };
    await caption(browser, component, "エージェントに頼む前：上は 12,000 円。", moved);
    expect(await asks(page, rangeSliderNames.dearest, 90)).toEqual({ ok: true, value: "90" });
    expect(await told.textContent()).toBe("Chosen: ¥4000 to ¥9000");
    await settled(page);
    await caption(browser, component, "上のつまみに 90 を頼んだ後：9,000 円になった。", moved);
  });

  test("moves a HueSlider and an AlphaSlider", async ({ browser, hydrated }) => {
    const component = "HueSlider";
    await focusOn(browser, colorSlidersSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, colorSlidersSectionId);
    const hue = section.getByRole("slider", { name: colorSliderNames.hue, exact: true });
    const opacity = section.getByRole("slider", { name: colorSliderNames.opacity, exact: true });
    const moved = { image: "agent-moves-colour", parts: [hue, opacity] };
    await caption(browser, component, "エージェントに頼む前：水色で、濃さは 60%。", moved);
    expect(await asks(page, colorSliderNames.hue, 330)).toEqual({ ok: true, value: "330" });
    expect(await asks(page, colorSliderNames.opacity, 0.9)).toEqual({ ok: true, value: "0.9" });
    await settled(page);
    await caption(browser, component, "330 度と 0.9 を頼んだ後：濃いピンクになった。", moved);
  });

  test("turns an AngleSlider", async ({ browser, hydrated }) => {
    const component = "AngleSlider";
    await focusOn(browser, angleSliderSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, angleSliderSectionId);
    const wind = section.getByRole("slider", { name: angleSliderNames.wind, exact: true });
    const told = section.getByRole("status", { name: angleSliderNames.told, exact: true });
    const turned = { image: "agent-turns-angle", parts: [wind, told] };
    await caption(browser, component, "エージェントに頼む前：北東の 45 度。", turned);
    expect(await asks(page, angleSliderNames.wind, 180)).toEqual({ ok: true, value: "180" });
    expect(await told.textContent()).toBe("180°");
    await settled(page);
    await caption(browser, component, "180 度を頼んだ後：南を向き、アプリに届いた。", turned);
  });

  test("moves the divider of a CompareSlider", async ({ browser, hydrated }) => {
    const component = "CompareSlider";
    const name = "Compare spring and autumn";
    await focusOn(browser, "compare-slider", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "compare-slider");
    const divider = section.getByRole("slider", { name, exact: true });
    const told = section.getByText("Spring:");
    const moved = { image: "agent-moves-divider", parts: [divider, told] };
    await caption(browser, component, "エージェントに頼む前：春と秋が半分ずつ。", moved);
    expect(await asks(page, name, 80)).toEqual({ ok: true, value: "80" });
    await expect.poll(() => told.textContent()).toBe("Spring: 80%");
    await settled(page);
    await caption(browser, component, "80 を頼んだ後：境目が動き、春が 80% になった。", moved);
  });
});
