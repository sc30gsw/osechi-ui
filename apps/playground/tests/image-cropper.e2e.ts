import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator, Page } from "playwright";
import {
  brokenPhoto,
  cropperNames,
  cropperPhotos,
  cropperSectionId,
  type cropperToggles,
  failedEarly,
} from "#/src/sections/image-cropper-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playgroundUrl, playwrightPage } from "#/tests/support/e2e-page.ts";
import { openHydrated, test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly, withParameter } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ImageCropperSection.tsx")).extend({
  reportsToTheConsole: async ({ platform: _platform }, use) => {
    await use(/^error: <img [^>]*src="data:image\/png;base64,broken"[^>]*> did not load$/);
  },
});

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
    await caption(browser, component, "操作の前：枠は写真のまん中を切り取る。");

    const { x, y } = await middle();
    await mouse.move(x, y);
    await mouse.down();
    await mouse.move(x + 60, y + 40, { steps: 6 });
    await mouse.up();
    await expect.poll(cropped).toBe("427 × 320 at 0, 0");
    await caption(browser, component, "ドラッグの後：写真が動き、端が枠に着くと止まる。");

    await mouse.wheel(0, -500);
    await expect.poll(shape).toEqual([1.5, 0, 0, 1.5]);
    await caption(browser, component, "ホイールの後：写真が 1.5 倍になる。");

    const zoomed = await cropped();
    await mouse.click(x + 80, y);
    await expect.poll(cropped).not.toBe(zoomed);
    await caption(browser, component, "押した後：押した所がまん中へ来る。");

    await slider.press("Home");
    await slider.press("PageUp");
    await expect.poll(shape).toEqual([2, 0, 0, 2]);
    await caption(browser, component, "スライダーの後：写真が 2 倍になる。");

    await tool("Rotate").click();
    await expect.poll(shape).toEqual([0, -2, 2, 0]);
    await tool("Flip horizontal").click();
    await expect.poll(shape).toEqual([0, 2, 2, 0]);
    await caption(browser, component, "回転と反転の後：写真が横倒しになり、左右が逆になる。");

    await tool("Reset").click();
    await expect.poll(shape).toEqual([1, 0, 0, 1]);
    await expect.poll(cropped).toBe("427 × 320 at 27, 0");
    await caption(browser, component, "リセットの後：写真が最初の状態に戻る。");

    await viewport.focus();
    await keyboard.press("+");
    await keyboard.press("+");
    await expect.poll(shape).toEqual([1.2, 0, 0, 1.2]);
    const before = await cropped();
    await keyboard.press("ArrowLeft");
    await expect.poll(cropped).not.toBe(before);
    await caption(browser, component, "キー操作の後：+ で大きくなり、矢印キーで動く。");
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
    await caption(browser, component, "resizable の前：枠につまみがない。");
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
    await caption(browser, component, "resizable の後：角を引くと枠が小さくなる。");
    const small = await width();
    await viewport.focus();
    await keyboard.press("]");
    await expect.poll(width).toBe(small + 10);
    await caption(browser, component, "キーで大きさを変えた後：] で枠が 10 ピクセル広がる。");
    await flip("Resize the window");
    await expect.poll(width).toBe(320);

    const corners = () => window.evaluate((node) => getComputedStyle(node).borderTopLeftRadius);
    expect(await corners()).toBe("0px");
    await flip("Cut a circle");
    await expect.poll(corners).toBe("50%");
    await caption(browser, component, "cropShape の後：枠が丸くなる。");
    await flip("Cut a circle");

    const lines = window.locator("[data-orientation]");
    expect(await lines.count()).toBe(0);
    await flip("Show the grid");
    await expect.poll(() => lines.count()).toBe(4);
    await caption(browser, component, "withGrid の後：4 本の線が枠を 3 等分する。");
    await flip("Show the grid");

    await flip("Square it");
    await expect.poll(cropped).toBe("320 × 320 at 80, 0");
    await caption(browser, component, "aspectRatio の後：表示域も枠も正方形になる。");
    await flip("Square it");

    await flip("Take the controls away");
    await expect.poll(() => slider.count()).toBe(0);
    await caption(browser, component, "withControls を切った後：ボタンとスライダーが消える。");
    await flip("Take the controls away");

    await tool("Rotate").click();
    await expect.poll(shape).toEqual([0, -1, 1, 0]);
    await flip("Show the night photo");
    await expect.poll(() => image.getAttribute("src")).toBe(cropperPhotos.night);
    await expect.poll(shape).toEqual([1, 0, 0, 1]);
    await caption(
      browser,
      component,
      "写真を替えた後：前の写真の回転は残らず、最初の向きで始まる。",
    );
    await flip("Show the night photo");

    await flip("Refuse every change");
    await tool("Rotate").click();
    expect(await shape()).toEqual([1, 0, 0, 1]);
    await caption(browser, component, "アプリが変更を断った後：回転のボタンを押しても回らない。");
    await flip("Refuse every change");

    await flip("Turn it off");
    await expect.poll(() => viewport.getAttribute("aria-disabled")).toBe("true");
    expect(await tool("Rotate").isDisabled()).toBe(true);
    expect(await slider.getAttribute("aria-disabled")).toBe("true");
    await caption(browser, component, "disabled の後：写真は動かず、操作部が薄くなる。");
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
    await caption(browser, component, "保存の前：切り取った画像はまだない。");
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
    await caption(browser, component, "保存の後：回した写真が丸く切り取られ、外側は透明になる。");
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
    await caption(browser, component, "操作の前：横向き、左右逆、1.5 倍で始まる。");
    await scan.focus();
    await page.keyboard.press("+");
    await expect.poll(asked).toBe("zoom 1.8");
    await page.keyboard.press("+");
    await expect.poll(asked).toBe("zoom 2");
    await expect.poll(shape).toEqual([0, -2, -2, 0]);
    await caption(browser, component, "+ を続けて押した後：2 倍で止まる。");
    await reset.click();
    await expect.poll(shape).toEqual([0, -1.5, -1.5, 0]);
    await caption(browser, component, "リセットの後：始まりの状態に戻る。");
  });

  test("the app is told of a photo that failed before the page was hydrated", async ({
    app,
    browser,
    hydrated,
    pagePath,
  }) => {
    const path = withParameter(pagePath, failedEarly);
    const markup = await (await fetch(playgroundUrl(app, path))).text();
    expect(markup).toContain(`src="${brokenPhoto}"`);

    await openHydrated(app, browser, path);
    await focusOn(browser, cropperSectionId, component);
    const { section } = partsOf(playwrightPage(hydrated));
    const told = section.getByRole("status", { name: "Failed photos", exact: true });
    await expect.poll(() => told.textContent()).toBe("1");
    await told.evaluate((node) => node.scrollIntoView({ block: "center" }));
    await caption(
      browser,
      component,
      "hydration の後：サーバーが送った写真の失敗が、アプリの onError に届いた。",
    );
  });
});
