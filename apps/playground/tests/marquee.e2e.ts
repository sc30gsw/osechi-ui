import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "Marquee";
const test = base.extend(showsOnly("../src/sections/MarqueeSection.tsx"));

describe("a row of teas that moves", () => {
  test("moves, stops and turns with its settings", async ({ browser, hydrated }) => {
    await focusOn(browser, "marquee", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "marquee");
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const press = (name: string) => button(name).click();
    const content = section.locator('[class*="Marquee-content"]');
    const band = section.locator('[class*="Marquee-root"]');
    const styleOf = (property: string) =>
      content.evaluate((read, name) => getComputedStyle(read).getPropertyValue(name), property);
    const place = () => content.evaluate((read) => read.getBoundingClientRect().x);
    const settled = () =>
      content.evaluate(async (read) => {
        await Promise.all(read.getAnimations().map(({ ready }) => ready));
      });

    const start = await place();
    await expect.poll(place).not.toBe(start);

    const paused = { image: "paused", parts: [band, button("Paused")] };
    await caption(browser, component, "押す前：お茶の名前が左へ流れ続けている。", paused);
    await press("Paused");
    await expect.poll(() => styleOf("animation-play-state")).toBe("paused");
    await settled();
    const still = await place();
    await page.waitForTimeout(300);
    expect(await place()).toBe(still);
    await caption(browser, component, "押した後：流れが止まった。", paused);
    await press("Paused");
    await expect.poll(() => styleOf("animation-play-state")).toBe("running");

    const reversed = { image: "reversed", parts: [band, button("Reversed")] };
    await caption(browser, component, "押す前：左へ流れている。", reversed);
    await press("Reversed");
    await expect.poll(() => styleOf("animation-direction")).toBe("reverse");
    await caption(browser, component, "押した後：右へ流れるようになった。", reversed);
    await press("Reversed");
    await expect.poll(() => styleOf("animation-direction")).toBe("normal");

    const sharp = { image: "without-fades", parts: [band, button("Without fades")] };
    await caption(browser, component, "押す前：両端が背景の色へ薄くなっている。", sharp);
    await press("Without fades");
    await expect
      .poll(() =>
        section
          .locator('[class*="Marquee-root"]')
          .evaluate((root) => getComputedStyle(root, "::before").content),
      )
      .toBe("none");
    await caption(browser, component, "押した後：両端がそのまま切れるようになった。", sharp);

    const column = { image: "up-and-down", parts: [band, button("Up and down")] };
    await caption(browser, component, "押す前：横に流れている。", column);
    await press("Up and down");
    await expect.poll(() => styleOf("flex-direction")).toBe("column");
    await page.mouse.move(1, 1);
    await expect.poll(() => styleOf("animation-play-state")).toBe("running");
    await caption(browser, component, "押した後：縦に流れるようになった。", column);

    const first = section.getByRole("button", { name: "Order", exact: true });
    const focused = { image: "focus-inside", parts: [band, first] };
    await caption(browser, component, "選ぶ前：縦に流れ続けている。", focused);
    expect(await styleOf("animation-play-state")).toBe("running");
    await first.focus();
    await expect.poll(() => styleOf("animation-play-state")).toBe("paused");
    await caption(
      browser,
      component,
      "選んだ後：中のボタンを選んでいる間、流れが止まった。",
      focused,
    );
  });
});
