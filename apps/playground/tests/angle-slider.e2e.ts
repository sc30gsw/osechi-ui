import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { angleSliderNames, angleSliderSectionId } from "#/src/sections/angle-slider-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/AngleSliderSection.tsx"));

const component = "AngleSlider";

const partsOf = (page: ReturnType<typeof playwrightPage>) => {
  const section = inSection(page, angleSliderSectionId);
  const thumb = section.getByRole("slider", { name: angleSliderNames.wind, exact: true });
  const root = thumb.locator("..");
  return {
    thumb,
    root,
    label: root.locator(".osechi-AngleSlider-label"),
    keys: page.keyboard,
    mouse: page.mouse,
    toggle: (name: string) => section.getByRole("button", { name, exact: true }),
    told: () =>
      section.getByRole("status", { name: angleSliderNames.told, exact: true }).textContent(),
    value: () => thumb.getAttribute("aria-valuenow"),
    focused: () => thumb.evaluate((element) => element === document.activeElement),
    placeAt: async (degrees: number) => {
      const box = await root.boundingBox();
      if (box === null) throw new Error("The slider is not shown.");
      const turn = (degrees * Math.PI) / 180;
      return {
        x: box.x + box.width / 2 + (Math.sin(turn) * box.width) / 3,
        y: box.y + box.height / 2 - (Math.cos(turn) * box.height) / 3,
      };
    },
  };
};

describe("AngleSlider on a freshly hydrated page", () => {
  test("a drag turns the thumb round the circle, and tells the app once at the release", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, angleSliderSectionId, component);
    const { focused, keys, mouse, placeAt, root, told, value } = partsOf(playwrightPage(hydrated));
    const of = { image: "drag", parts: [root] };

    await caption(browser, component, "ドラッグの前：針は 45° を指す。", of);
    const from = await placeAt(45);
    await mouse.move(from.x, from.y);
    await mouse.down();
    for (const degrees of [80, 120, 180]) {
      const { x, y } = await placeAt(degrees);
      await mouse.move(x, y, { steps: 4 });
    }
    await expect.poll(value).toBe("180");
    expect(await told()).toBe("Dragging");
    await mouse.up();
    await expect.poll(told).toBe("180°");
    await caption(browser, component, "ドラッグの後：針は真下の 180° を指す。", of);
    await keys.press("ArrowRight");
    await expect.poll(value).toBe("181");
    expect(await focused()).toBe(true);
    await caption(browser, component, "続けて → を押した後：そのまま 181° へ進む。", of);
  });

  test("the keys go round the circle, and only to the marks when they are the only values", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, angleSliderSectionId, component);
    const { keys, mouse, placeAt, root, thumb, toggle, value } = partsOf(playwrightPage(hydrated));
    const ofKeys = { image: "keys", parts: [root] };
    const points = toggle(angleSliderNames.points);
    const ofPoints = { image: "marks", parts: [root, points] };

    await thumb.focus();
    await caption(browser, component, "押す前：45°。", ofKeys);
    await keys.press("PageUp");
    await expect.poll(value).toBe("55");
    await caption(browser, component, "Page Up を押した後：10° 進んで 55°。", ofKeys);
    await keys.press("End");
    await expect.poll(value).toBe("359");
    await caption(browser, component, "End を押した後：最後の 359°。", ofKeys);
    await keys.press("ArrowRight");
    await expect.poll(value).toBe("0");
    await caption(browser, component, "→ を押した後：一周して 0°。", ofKeys);

    await points.click();
    await thumb.focus();
    await caption(browser, component, "目盛りだけを選べる設定：0° から始める。", ofPoints);
    await keys.press("ArrowLeft");
    await expect.poll(value).toBe("315");
    await caption(browser, component, "← を押した後：一周して隣の目盛り NW へ。", ofPoints);
    const between = await placeAt(100);
    await mouse.click(between.x, between.y);
    await expect.poll(value).toBe("90");
    await caption(browser, component, "100° を押した後：近い目盛り E の 90° へ。", ofPoints);
  });

  test("the settings change the thumb and the number, and keep the value from the user", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, angleSliderSectionId, component);
    const { keys, label, root, thumb, toggle, value } = partsOf(playwrightPage(hydrated));
    const { bare, disabled, long, readOnly } = angleSliderNames;
    const of = (image: string, name: string) => ({ image, parts: [root, toggle(name)] });

    await caption(browser, component, "thumbSize を変える前：針は短い。", of("thumb-size", long));
    await toggle(long).click();
    await caption(
      browser,
      component,
      "thumbSize を 60 にした後：針が長い。",
      of("thumb-size", long),
    );
    await toggle(long).click();

    await caption(browser, component, "withLabel を外す前：数字が出る。", of("label", bare));
    expect(await label.count()).toBe(1);
    await toggle(bare).click();
    await expect.poll(() => label.count()).toBe(0);
    await caption(browser, component, "withLabel を外した後：数字が消える。", of("label", bare));
    await toggle(bare).click();

    await toggle(readOnly).click();
    await thumb.focus();
    await caption(browser, component, "readOnly：→ を押す前は 45°。", of("read-only", readOnly));
    await keys.press("ArrowRight");
    expect(await value()).toBe("45");
    await caption(browser, component, "readOnly：→ を押した後も 45°。", of("read-only", readOnly));
    await toggle(readOnly).click();

    await caption(browser, component, "disabled にする前。", of("disabled", disabled));
    await toggle(disabled).click();
    expect(await thumb.getAttribute("tabindex")).toBe("-1");
    await caption(
      browser,
      component,
      "disabled にした後：薄くなり、Tab も飛ばす。",
      of("disabled", disabled),
    );
  });

  test("the step and the large step move the value, and the form sends it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, angleSliderSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, angleSliderSectionId);
    const thumb = section.getByRole("slider", { name: angleSliderNames.sail, exact: true });
    const sent = section.getByRole("status", { name: angleSliderNames.sent, exact: true });
    const value = () => thumb.getAttribute("aria-valuenow");
    const of = { image: "form", parts: [thumb.locator(".."), sent] };

    await thumb.focus();
    await caption(browser, component, "押す前：90°。", of);
    await page.keyboard.press("ArrowRight");
    await expect.poll(value).toBe("95");
    await page.keyboard.press("PageUp");
    await expect.poll(value).toBe("140");
    await section.getByRole("button", { name: "Send the sail", exact: true }).click();
    await expect.poll(() => sent.textContent()).toBe("140");
    await caption(
      browser,
      component,
      "→ で 5°、Page Up で 45° 進めて送った後：フォームは 140 を送る。",
      of,
    );
  });
});
