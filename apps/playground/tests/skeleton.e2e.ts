import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/SkeletonSection.tsx"));

const component = "Skeleton";

function lookOf(root: HTMLElement) {
  const { width, height } = root.getBoundingClientRect();
  const highlight = getComputedStyle(root, "::after");
  return {
    width: Math.round(width),
    height: Math.round(height),
    corner: getComputedStyle(root).borderTopLeftRadius,
    covered: getComputedStyle(root, "::before").content !== "none",
    moves: highlight.animationName !== "none",
    direction: highlight.animationDirection,
  };
}

describe("Skeleton in a freshly hydrated page", () => {
  test("the placeholder covers the message while it loads and shows it in the same place once loaded, and each setting changes it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "skeleton", component);
    const section = inSection(playwrightPage(hydrated), "skeleton");
    const message = section.getByTestId("skeleton-message");
    const avatar = section.getByTestId("skeleton-avatar");
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();

    await caption(
      browser,
      component,
      "Loading: before (on). Grey blocks cover the avatar, the name and the message.",
    );
    const loading = await message.evaluate(lookOf);
    expect(loading.covered).toBe(true);
    expect(await message.getAttribute("aria-busy")).toBe("true");

    await toggle("Loading");
    await caption(
      browser,
      component,
      "Loading: after (off). The name and the message show, in the place the blocks held.",
    );
    const loaded = await message.evaluate(lookOf);
    expect(loaded.covered).toBe(false);
    expect(await message.getAttribute("aria-busy")).toBeNull();
    expect([loaded.width, loaded.height]).toEqual([loading.width, loading.height]);
    await toggle("Loading");

    await caption(
      browser,
      component,
      "Animate: before (on). A highlight crosses each block from left to right.",
      2400,
    );
    expect((await message.evaluate(lookOf)).moves).toBe(true);
    await toggle("Animate");
    await caption(browser, component, "Animate: after (off). The blocks stand still.", 2400);
    const still = await message.evaluate(lookOf);
    expect(still.moves).toBe(false);
    expect(still.covered).toBe(true);
    await toggle("Animate");

    await caption(browser, component, "Circle: before (on). The avatar is a circle 56 px wide.");
    expect(await avatar.evaluate(lookOf)).toMatchObject({ width: 56, height: 56 });
    await toggle("Circle");
    await caption(
      browser,
      component,
      "Circle: after (off). The avatar takes its own width, 112 px, and small corners.",
    );
    expect(await avatar.evaluate(lookOf)).toMatchObject({ width: 112, height: 56, corner: "4px" });

    await caption(
      browser,
      component,
      "Narrow and tall: before (off). The message block is as wide as the card and as high as its text.",
    );
    const { width } = await message.evaluate(lookOf);
    await toggle("Narrow and tall");
    await caption(
      browser,
      component,
      "Narrow and tall: after (on). The message block is half as wide and 72 px high.",
    );
    const sized = await message.evaluate(lookOf);
    expect(sized.height).toBe(72);
    expect(Math.abs(sized.width - width / 2)).toBeLessThanOrEqual(1);

    await caption(browser, component, "Rounded corners: before (off). The corners are small.");
    expect((await message.evaluate(lookOf)).corner).toBe("4px");
    await toggle("Rounded corners");
    await caption(browser, component, "Rounded corners: after (on). The corners are round.");
    expect((await message.evaluate(lookOf)).corner).toBe("12px");

    await caption(
      browser,
      component,
      "Right to left: before (off). The highlight goes from left to right.",
      2400,
    );
    expect((await message.evaluate(lookOf)).direction).toBe("normal");
    await toggle("Right to left");
    await caption(
      browser,
      component,
      "Right to left: after (on). The highlight goes from right to left.",
      2400,
    );
    expect((await message.evaluate(lookOf)).direction).toBe("reverse");
  });

  test("the highlight stands still for a user who asks for reduced motion, and the placeholder stays", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "skeleton", component);
    const page = playwrightPage(hydrated);
    const message = inSection(page, "skeleton").getByTestId("skeleton-message");

    await caption(
      browser,
      component,
      "Reduced motion: before (not asked for). The highlight moves.",
      2400,
    );
    expect((await message.evaluate(lookOf)).moves).toBe(true);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await caption(
      browser,
      component,
      "Reduced motion: after (asked for). The blocks stay and stand still.",
      2400,
    );
    const still = await message.evaluate(lookOf);
    expect(still.moves).toBe(false);
    expect(still.covered).toBe(true);
  });
});
