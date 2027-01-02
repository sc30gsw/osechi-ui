import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const component = "Meter";
const test = base.extend(showsOnly("../src/sections/MeterSection.tsx"));

describe("a disk that fills up and a battery that runs down", () => {
  test("fills to the amount and changes its colour with it", async ({ browser, hydrated }) => {
    await focusOn(browser, "meter", component);
    const section = inSection(playwrightPage(hydrated), "meter");
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const disk = section.getByTestId("meter-disk");
    const battery = section.getByTestId("meter-battery");
    const tones = async () => [
      await disk.getAttribute("data-tone"),
      await battery.getAttribute("data-tone"),
    ];
    const share = () =>
      disk.evaluate((root) => {
        const width = (part: string) =>
          root.querySelector(`[class*="Meter-${part}"]`)?.getBoundingClientRect().width ?? 0;
        return Math.round((width("bar") / width("track")) * 100);
      });

    const amounts = { image: "amounts", parts: [disk, battery, button("65% used")] };
    await caption(browser, component, "30%：ディスクも電池も良いので、緑。", amounts);
    expect(await tones()).toEqual(["good", "good"]);
    expect(await share()).toBe(30);
    await button("65% used").click();
    await expect.poll(share).toBe(65);
    await caption(browser, component, "65% を押した後：どちらも黄色に変わった。", amounts);
    expect(await tones()).toEqual(["fair", "fair"]);

    const nearlyFull = { image: "nearly-full", parts: [disk, battery, button("90% used")] };
    await caption(browser, component, "90% を押す前：どちらも黄色。", nearlyFull);
    await button("90% used").click();
    await expect.poll(share).toBe(90);
    await caption(
      browser,
      component,
      "押した後：空きが少ないディスクも、残りが少ない電池も、赤い。",
      nearlyFull,
    );
    expect(await tones()).toEqual(["poor", "poor"]);
    expect(await disk.getAttribute("aria-valuetext")).toBe("90%");
    expect(await section.getByTestId("meter-room").getAttribute("aria-valuetext")).toBe("38 °C");
  });

  test("takes its text, its size and its colour from its settings", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "meter", component);
    const section = inSection(playwrightPage(hydrated), "meter");
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const disk = section.getByTestId("meter-disk");
    const track = disk.locator('[class*="Meter-track"]');
    const height = async () => (await sizeOf(track)).height;

    const text = { image: "text", parts: [disk, button("In gigabytes")] };
    await caption(browser, component, "押す前：量は「30%」と出ている。", text);
    await button("In gigabytes").click();
    await caption(browser, component, "押した後：「6 of 20 GB」と出た。", text);
    expect(await disk.getAttribute("aria-valuetext")).toBe("6 of 20 GB");

    const colour = () =>
      disk
        .locator('[class*="Meter-bar"]')
        .evaluate((root) => getComputedStyle(root).backgroundColor);
    const green = await colour();
    const shape = {
      image: "shape",
      parts: [disk, button("A thick track"), button("Square corners"), button("Violet")],
    };
    await caption(browser, component, "3 つを押す前：細く、角が丸く、緑。", shape);
    expect(await height()).toBe(8);
    await button("A thick track").click();
    await button("Square corners").click();
    await button("Violet").click();
    await expect.poll(height).toBe(16);
    await disk.evaluate((root) =>
      Promise.all(root.getAnimations({ subtree: true }).map(({ finished }) => finished)),
    );
    expect(await track.evaluate((root) => getComputedStyle(root).borderRadius)).toBe("0px");
    expect(await colour()).not.toBe(green);
    await caption(browser, component, "押した後：太く、角が四角く、紫になった。", shape);

    const bare = { image: "only-the-track", parts: [disk, button("Only the track")] };
    await caption(browser, component, "押す前：名前と量が棒の上にある。", bare);
    await button("Only the track").click();
    await caption(browser, component, "押した後：棒だけになった。読み上げの名前は残る。", bare);
    expect(await disk.getAttribute("aria-label")).toBe("Disk");
    expect(await disk.evaluate((root) => root.textContent)).toBe("");
  });
});
