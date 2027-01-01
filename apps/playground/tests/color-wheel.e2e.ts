import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { colorWheelNames, colorWheelSectionId } from "#/src/sections/color-wheel-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ColorWheelSection.tsx"));

const component = "ColorWheel";

const partsOf = (page: ReturnType<typeof playwrightPage>) => {
  const section = inSection(page, colorWheelSectionId);
  const thumb = section.getByRole("slider", { name: colorWheelNames.paint, exact: true });
  const root = thumb.locator("..");
  return {
    thumb,
    root,
    swatch: section.getByRole("img", { name: "Paint", exact: true }),
    keys: page.keyboard,
    mouse: page.mouse,
    toggle: (name: string) => section.getByRole("button", { name, exact: true }),
    told: () =>
      section.getByRole("status", { name: colorWheelNames.told, exact: true }).textContent(),
    read: () => thumb.getAttribute("aria-valuetext"),
    placeAt: async (degrees: number) => {
      const box = await root.boundingBox();
      if (box === null) throw new Error("The wheel is not shown.");
      const turn = (degrees * Math.PI) / 180;
      const radius = box.width / 2 - 12;
      return {
        x: box.x + box.width / 2 + Math.sin(turn) * radius,
        y: box.y + box.height / 2 - Math.cos(turn) * radius,
      };
    },
  };
};

describe("ColorWheel on a freshly hydrated page", () => {
  test("a drag round the ring changes the hue, and tells the app at the release", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, colorWheelSectionId, component);
    const { mouse, placeAt, read, root, swatch, told } = partsOf(playwrightPage(hydrated));
    const of = { image: "drag", parts: [root, swatch] };

    await caption(browser, component, "ドラッグの前：色相は 210° で、見本は青。", of);
    const from = await placeAt(210);
    await mouse.move(from.x, from.y);
    await mouse.down();
    for (const degrees of [170, 140, 120]) {
      const { x, y } = await placeAt(degrees);
      await mouse.move(x, y, { steps: 4 });
    }
    await expect.poll(read).toBe("120°");
    expect(await told()).toBe("Dragging");
    await mouse.up();
    await expect.poll(told).toBe("120°");
    await caption(browser, component, "ドラッグの後：色相は 120° で、見本は緑になった。", of);
  });

  test("the keys move the thumb and go round the ring", async ({ browser, hydrated }) => {
    await focusOn(browser, colorWheelSectionId, component);
    const { keys, read, root, swatch, thumb } = partsOf(playwrightPage(hydrated));
    const of = { image: "keys", parts: [root, swatch] };

    await thumb.focus();
    await caption(browser, component, "押す前：210°。", of);
    await keys.press("PageUp");
    await expect.poll(read).toBe("220°");
    await caption(browser, component, "Page Up を押した後：10° 進んで 220°。", of);
    await keys.press("End");
    await expect.poll(read).toBe("359°");
    await caption(browser, component, "End を押した後：最後の 359°。", of);
    await keys.press("ArrowRight");
    await expect.poll(read).toBe("0°");
    await caption(browser, component, "→ を押した後：一周して 0°。", of);
  });

  test("the settings change the ring and the thumb, and disabled keeps the user out", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, colorWheelSectionId, component);
    const { mouse, placeAt, read, root, thumb, toggle } = partsOf(playwrightPage(hydrated));
    const { bare, disabled, soft, thick } = colorWheelNames;
    const cases = [
      [soft, "tone", "saturation と lightness を変える前。", "60 と 75 にした後：淡い色の輪。"],
      [thick, "thickness", "thickness を変える前：輪は 24px。", "40 にした後：輪もつまみも太い。"],
      [bare, "thumb", "withThumbIndicator を外す前。", "外した後：つまみが見えない。"],
    ] as const;
    for (const [name, image, before, after] of cases) {
      const of = { image, parts: [root, toggle(name)] };
      await caption(browser, component, before, of);
      await toggle(name).click();
      await caption(browser, component, after, of);
      await toggle(name).click();
    }

    const of = { image: "disabled", parts: [root, toggle(disabled)] };
    await caption(browser, component, "disabled にする前。", of);
    await toggle(disabled).click();
    const { x, y } = await placeAt(90);
    await mouse.click(x, y);
    expect(await read()).toBe("210°");
    expect(await thumb.getAttribute("tabindex")).toBe("-1");
    await caption(browser, component, "disabled にして押した後：薄くなり、値は 210° のまま。", of);
  });

  test("a small wheel moves by its step, says its own text, and the form sends its value", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, colorWheelSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, colorWheelSectionId);
    const thumb = section.getByRole("slider", { name: colorWheelNames.trim, exact: true });
    const sent = section.getByRole("status", { name: colorWheelNames.sent, exact: true });
    const of = { image: "form", parts: [thumb.locator(".."), sent] };

    await thumb.focus();
    await caption(browser, component, "押す前：30°。", of);
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => thumb.getAttribute("aria-valuetext")).toBe("45 of 360");
    await section.getByRole("button", { name: "Send the trim", exact: true }).click();
    await expect.poll(() => sent.textContent()).toBe("45");
    await caption(browser, component, "→ で 15° 進めて送った後：フォームは 45 を送る。", of);
  });
});
