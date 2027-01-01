import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  deviceFrameAddress,
  deviceFrameImageName,
  deviceFrameSectionId,
  type deviceFrameSetups,
} from "#/src/sections/device-frame-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DeviceFrameSection.tsx"));

const component = "DeviceFrame";

describe("an image in a DeviceFrame", () => {
  test("covers the screen of an upright phone, an Android phone, a phone on its side and a browser window, each as wide as it is given", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, deviceFrameSectionId, component);
    const section = inSection(playwrightPage(hydrated), deviceFrameSectionId);
    const picture = section.getByRole("img", { name: deviceFrameImageName });
    const facts = () =>
      picture.evaluate((image) => {
        const screen = image.parentElement;
        const frame = screen?.parentElement;
        if (!screen || !frame) throw new Error("the image is not in a screen");
        const { width, height } = frame.getBoundingClientRect();
        return {
          frame: [Math.round(width), Math.round(height)],
          corner: Math.round(Number.parseFloat(getComputedStyle(frame).borderTopLeftRadius)),
          covers:
            image.clientWidth === screen.clientWidth && image.clientHeight === screen.clientHeight,
          scheme: getComputedStyle(screen).colorScheme,
        };
      });
    const step = async (
      name: keyof typeof deviceFrameSetups,
      image: string,
      [before, after]: readonly [string, string],
      expected: readonly [width: number, height: number],
      corner?: number,
    ) => {
      const button = section.getByRole("button", { name, exact: true });
      const shown = { image, parts: [button, section.locator(".osechi-DeviceFrame-root")] };
      await caption(browser, component, before, shown);
      await button.click();
      expect(await facts()).toMatchObject({
        frame: expected,
        covers: true,
        ...(corner === undefined ? {} : { corner }),
      });
      await caption(browser, component, after, shown);
      await button.click();
    };

    expect(await facts()).toEqual({
      frame: [197, 415],
      corner: 33,
      covers: true,
      scheme: "light",
    });
    await step(
      "Android",
      "device-frame-android",
      [
        "押す前：電話のボタンが左右にあり、角が丸い。",
        "「Android」を押した後：ボタンが右だけになり、角と縁が小さくなった。",
      ],
      [197, 415],
      20,
    );
    await step(
      "Landscape",
      "device-frame-landscape",
      [
        "押す前：縦に持った電話の中に画像がある。",
        "「Landscape」を押した後：電話が横になり、画像は画面を覆ったまま。",
      ],
      [200, 95],
    );
    await step(
      "Wide camera",
      "device-frame-camera",
      ["押す前：画面の上の穴は丸い。", "「Wide camera」を押した後：穴が横に長くなった。"],
      [197, 415],
    );
    await step(
      "Browser",
      "device-frame-browser",
      [
        "押す前：電話の中に画像がある。",
        "「Browser」を押した後：アドレスの欄があるブラウザの枠になった。",
      ],
      [200, 125],
    );
    await step(
      "Dark frame",
      "device-frame-dark",
      ["押す前：枠はページと同じ明るい色。", "「Dark frame」を押した後：枠だけが暗くなった。"],
      [197, 415],
    );

    await section.getByRole("button", { name: "Browser", exact: true }).click();
    await section.getByText(deviceFrameAddress).waitFor();
    await section.getByRole("button", { name: "Dark frame", exact: true }).click();
    expect((await facts()).scheme).toBe("dark");
  });
});
