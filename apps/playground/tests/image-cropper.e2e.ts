import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator, Page } from "playwright";
import {
  cropperNames,
  cropperPhotos,
  cropperSectionId,
  type cropperToggles,
} from "#/src/sections/image-cropper-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ImageCropperSection.tsx"));

const component = "ImageCropper";

const shapeOf = (image: Locator) =>
  image.evaluate((node) => {
    const { a, b, c, d } = new DOMMatrix(getComputedStyle(node).transform);
    return [a, b, c, d].map((value) => Math.round(value * 100) / 100 + 0);
  });

function partsOf(page: Page) {
  const section = inSection(page, cropperSectionId);
  const usual = section.locator(`[data-ref="${component}"]`);
  const viewport = usual.getByRole("group", { name: "Image cropper", exact: true });
  const button = (name: string) => section.getByRole("button", { name, exact: true });
  const image = viewport.locator("img");
  return {
    section,
    viewport,
    button,
    image,
    window: viewport.locator("[data-shape]"),
    tool: (name: string) => usual.getByRole("button", { name, exact: true }),
    slider: usual.getByRole("slider", { name: "Zoom", exact: true }),
    flip: async (name: (typeof cropperToggles)[number]) => {
      await button(name).click();
      await viewport.evaluate((node) => node.scrollIntoView({ block: "center" }));
    },
    cropped: () => section.getByRole("status", { name: "Cropped", exact: true }).textContent(),
    shape: () => shapeOf(image),
    middle: async () => {
      const box = await viewport.boundingBox();
      if (box === null) throw new Error("the cropper is not on the page");
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    },
  };
}

describe("the image cropper of the playground", () => {
  test("a photo is dragged, zoomed, turned, tapped and put back, by the mouse and by the keyboard, and the app is told the cropped rectangle", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, cropperSectionId, component);
    const page = playwrightPage(hydrated);
    const { viewport, tool, slider, cropped, shape, middle } = partsOf(page);
    const { mouse, keyboard } = page;

    await viewport.evaluate((node) => node.scrollIntoView({ block: "center" }));
    await expect.poll(cropped).toBe("427 × 320 at 27, 0");
    await caption(browser, component, "Before: the window holds the middle of the photo.");

    const { x, y } = await middle();
    await mouse.move(x, y);
    await mouse.down();
    await mouse.move(x + 60, y + 40, { steps: 6 });
    await mouse.up();
    await expect.poll(cropped).toBe("427 × 320 at 0, 0");
    await caption(browser, component, "Drag: the photo moves until its edge meets the window.");

    await mouse.wheel(0, -500);
    await expect.poll(shape).toEqual([1.5, 0, 0, 1.5]);
    await caption(browser, component, "Wheel: the photo grows to 1.5 times.");

    const zoomed = await cropped();
    await mouse.click(x + 80, y);
    await expect.poll(cropped).not.toBe(zoomed);
    await caption(browser, component, "Tap: the place that was pressed goes to the middle.");

    await slider.fill("2");
    await expect.poll(shape).toEqual([2, 0, 0, 2]);
    await caption(browser, component, "Slider: the photo grows to 2 times.");

    await tool("Rotate").click();
    await expect.poll(shape).toEqual([0, -2, 2, 0]);
    await tool("Flip horizontal").click();
    await expect.poll(shape).toEqual([0, 2, 2, 0]);
    await caption(browser, component, "Rotate and flip: the photo lies on its side, mirrored.");

    await tool("Reset").click();
    await expect.poll(shape).toEqual([1, 0, 0, 1]);
    await expect.poll(cropped).toBe("427 × 320 at 27, 0");
    await caption(browser, component, "Reset: the photo is as it was first.");

    await viewport.focus();
    await keyboard.press("+");
    await keyboard.press("+");
    await expect.poll(shape).toEqual([1.2, 0, 0, 1.2]);
    const before = await cropped();
    await keyboard.press("ArrowLeft");
    await expect.poll(cropped).not.toBe(before);
    await caption(browser, component, "Keyboard: + zooms, and the arrow keys move the photo.");
  });

  test("each button after the croppers changes the first one, checked before and after", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, cropperSectionId, component);
    const page = playwrightPage(hydrated);
    const { viewport, tool, image, slider, window, flip, cropped, shape } = partsOf(page);
    const { keyboard } = page;
    const width = async () => Math.round((await window.boundingBox())?.width ?? 0);
    const handles = window.locator("[data-corner]");

    await expect.poll(width).toBe(320);
    expect(await handles.count()).toBe(0);
    await caption(browser, component, "Resize: before. The window has no handle.");
    await flip("Resize the window");
    await expect.poll(() => handles.count()).toBe(4);
    const corner = await handles.last().boundingBox();
    if (corner === null) throw new Error("the window has no corner");
    const from = { x: corner.x + corner.width / 2, y: corner.y + corner.height / 2 };
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x - 90, from.y - 60, { steps: 6 });
    await page.mouse.up();
    await expect.poll(width).toBeLessThan(300);
    await caption(browser, component, "Resize: after. A pull on a corner made the window smaller.");
    const small = await width();
    await viewport.focus();
    await keyboard.press("]");
    await expect.poll(width).toBe(small + 10);
    await caption(browser, component, "Resize by the keyboard: ] makes it 10 pixels wider.");
    await flip("Resize the window");
    await expect.poll(width).toBe(320);

    const corners = () => window.evaluate((node) => getComputedStyle(node).borderTopLeftRadius);
    expect(await corners()).toBe("0px");
    await flip("Cut a circle");
    await expect.poll(corners).toBe("50%");
    await caption(browser, component, "Circle: the window is round.");
    await flip("Cut a circle");

    const lines = window.locator("[data-orientation]");
    expect(await lines.count()).toBe(0);
    await flip("Show the grid");
    await expect.poll(() => lines.count()).toBe(4);
    await caption(browser, component, "Grid: four lines cut the window in thirds.");
    await flip("Show the grid");

    await flip("Square it");
    await expect.poll(cropped).toBe("320 × 320 at 80, 0");
    await caption(browser, component, "Square: the viewport and the window are as wide as high.");
    await flip("Square it");

    await flip("Take the controls away");
    await expect.poll(() => slider.count()).toBe(0);
    await caption(browser, component, "Controls: the buttons and the slider are gone.");
    await flip("Take the controls away");

    await tool("Rotate").click();
    await expect.poll(shape).toEqual([0, -1, 1, 0]);
    await flip("Show the night photo");
    await expect.poll(() => image.getAttribute("src")).toBe(cropperPhotos.night);
    await expect.poll(shape).toEqual([1, 0, 0, 1]);
    await caption(
      browser,
      component,
      "Another photo: it starts unturned, though the first was turned.",
    );
    await flip("Show the night photo");

    await flip("Refuse every change");
    await tool("Rotate").click();
    expect(await shape()).toEqual([1, 0, 0, 1]);
    await caption(browser, component, "Refused: the app keeps the rotation, and nothing turns.");
    await flip("Refuse every change");

    await flip("Turn it off");
    await expect.poll(() => viewport.getAttribute("aria-disabled")).toBe("true");
    expect(await tool("Rotate").isDisabled()).toBe(true);
    expect(await slider.isDisabled()).toBe(true);
    await caption(
      browser,
      component,
      "Disabled: the photo stays, and the controls are half as strong.",
    );
  });

  test("an app with controls of its own turns the avatar and saves the picture of the crop", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, cropperSectionId, component);
    const page = playwrightPage(hydrated);
    const { section, button } = partsOf(page);
    const avatar = section.getByRole("group", { name: cropperNames.avatar, exact: true });
    const picture = section.getByRole("img", { name: cropperNames.crop, exact: true });

    await avatar.evaluate((node) => node.scrollIntoView({ block: "center" }));
    expect(await picture.count()).toBe(0);
    await caption(browser, component, "Save: before. The page shows no picture of the crop.");
    await button("Turn right").click();
    await button("Save the avatar").click();
    await expect
      .poll(() =>
        picture.evaluate((node) => {
          const { complete, naturalWidth, naturalHeight } = node as HTMLImageElement;
          return complete && naturalWidth > 0 && naturalWidth === naturalHeight;
        }),
      )
      .toBe(true);
    const corner = await picture.evaluate((node) => {
      const canvas = document.createElement("canvas");
      Object.assign(canvas, { width: 1, height: 1 });
      const paint = canvas.getContext("2d");
      paint?.drawImage(node as HTMLImageElement, 0, 0);
      return paint?.getImageData(0, 0, 1, 1).data[3];
    });
    expect(corner).toBe(0);
    await caption(
      browser,
      component,
      "Save: after. The picture is the turned circle, clear outside.",
    );
  });

  test("a scan starts turned, mirrored and zoomed, keeps to its limits, and Reset gives that start back", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, cropperSectionId, component);
    const page = playwrightPage(hydrated);
    const { section } = partsOf(page);
    const scan = section.getByRole("group", { name: cropperNames.scan, exact: true });
    const reset = scan.locator("..").getByRole("button", { name: "Reset", exact: true });
    const asked = () =>
      section.getByRole("status", { name: "Asked last", exact: true }).textContent();
    const shape = () => shapeOf(scan.locator("img"));

    await scan.evaluate((node) => node.scrollIntoView({ block: "center" }));
    await expect.poll(shape).toEqual([0, -1.5, -1.5, 0]);
    await caption(browser, component, "Scan: before. It starts on its side, mirrored and zoomed.");
    await scan.focus();
    await page.keyboard.press("+");
    await expect.poll(asked).toBe("zoom 1.8");
    await page.keyboard.press("+");
    await expect.poll(asked).toBe("zoom 2");
    await expect.poll(shape).toEqual([0, -2, -2, 0]);
    await caption(browser, component, "Limit: the photo grows to 2 times, and no more.");
    await reset.click();
    await expect.poll(shape).toEqual([0, -1.5, -1.5, 0]);
    await caption(browser, component, "Scan: after Reset. It is as it started.");
  });
});
