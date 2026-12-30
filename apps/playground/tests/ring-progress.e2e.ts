import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "RingProgress";
const test = base.extend(showsOnly("../src/sections/RingProgressSection.tsx"));

describe("a ring of what is in stock", () => {
  test("follows its sections and settings, and tells of a section beside the pointer", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "ring-progress", component, ["[data-osechi-shared-portal-node]"]);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "ring-progress");
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const press = (name: string) => button(name).click();
    const bar = (name: string) => section.getByRole("progressbar", { name, exact: true });
    const ring = section.locator('[class*="RingProgress-root"]').first();
    const tooltip = inSection(page, "ring-progress-tooltip");

    const stands = () =>
      expect
        .poll(() => section.evaluate((root) => root.ownerDocument.getAnimations().length))
        .toBe(0);
    const seen = () =>
      ring
        .locator("circle")
        .evaluateAll(
          (circles) =>
            circles.filter(
              (circle) =>
                getComputedStyle(circle).strokeOpacity === "1" &&
                Number.parseFloat(getComputedStyle(circle).strokeDasharray) > 0,
            ).length,
        );

    expect(await bar("Sencha").getAttribute("aria-valuenow")).toBe("40");

    const grown = { image: "more-sencha", parts: [ring, button("More sencha")] };
    await caption(browser, component, "押す前：緑が 40、全部で 65%。", grown);
    await press("More sencha");
    await expect.poll(() => bar("Sencha").getAttribute("aria-valuenow")).toBe("60");
    await expect.poll(() => section.getByText("85%", { exact: true }).count()).toBe(1);
    await stands();
    await caption(browser, component, "押した後：緑が 60 に伸び、全部で 85% になった。", grown);

    const box = await ring.boundingBox();
    if (box === null) throw new Error("the ring is not drawn");
    const pointed = { image: "tooltip", parts: [ring, tooltip] };
    await caption(browser, component, "乗せる前：説明は出ていない。", pointed);
    await page.mouse.move(box.x + box.width * 0.88, box.y + box.height / 2, { steps: 8 });
    await expect.poll(() => tooltip.isVisible()).toBe(true);
    await caption(browser, component, "乗せた後：マウスの横に説明が出た。", pointed);

    const round = { image: "round-caps", parts: [ring, button("Round caps")] };
    await caption(browser, component, "押す前：色の端はまっすぐ切れている。", round);
    await press("Round caps");
    await expect.poll(() => bar("Sencha").getAttribute("stroke-linecap")).toBe("round");
    await stands();
    await caption(browser, component, "押した後：色の端が丸くなった。", round);
    await press("Round caps");
    await expect.poll(() => bar("Sencha").getAttribute("stroke-linecap")).toBe("butt");
    await stands();

    const cut = { image: "segments", parts: [ring, button("Segments")] };
    await caption(browser, component, "押す前：輪はつながっている。", cut);
    await press("Segments");
    await expect.poll(() => bar("Tea in stock").getAttribute("aria-valuenow")).toBe("85");
    expect(await ring.locator("circle").count()).toBe(20);
    await stands();
    expect(await seen()).toBe(20);
    await caption(browser, component, "押した後：輪が 20 個に区切られた。", cut);

    const bottom = { image: "starts-at-the-bottom", parts: [ring, button("Starts at the bottom")] };
    await caption(browser, component, "押す前：色は上から始まる。", bottom);
    await press("Starts at the bottom");
    await expect
      .poll(() =>
        ring.evaluate((read) => getComputedStyle(read).getPropertyValue("--rp-start-angle")),
      )
      .toBe("90deg");
    await stands();
    expect(await seen()).toBe(20);
    await caption(browser, component, "押した後：色が下から始まるようになった。", bottom);

    await press("Thin");
    await expect.poll(() => ring.locator("circle").first().getAttribute("stroke-width")).toBe("6");
  });
});
