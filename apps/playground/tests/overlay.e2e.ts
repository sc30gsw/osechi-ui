import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/OverlaySection.tsx"));

type Look = {
  present: boolean;
  background: string;
  image: string;
  filter: string;
  position: string;
  display: string;
  radius: string;
  centred: boolean;
};

function channelsOf(color: string): string {
  const numbers = (color.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  const scale = color.startsWith("color(") ? 255 : 1;
  const [red = 0, green = 0, blue = 0, alpha = 1] = numbers;
  return `${Math.round(red * scale)} ${Math.round(green * scale)} ${Math.round(blue * scale)} / ${alpha}`;
}

function lookOfOverlay(): Look {
  const overlay = document.querySelector<HTMLElement>("[data-testid=overlay-live]");
  if (overlay === null) {
    return {
      present: false,
      background: "",
      image: "",
      filter: "",
      position: "",
      display: "",
      radius: "",
      centred: false,
    };
  }
  const style = getComputedStyle(overlay);
  const box = overlay.getBoundingClientRect();
  const content = overlay.querySelector("[data-testid=overlay-content]")?.getBoundingClientRect();
  return {
    present: true,
    background: style.backgroundColor,
    image: style.backgroundImage,
    filter: style.backdropFilter || style.getPropertyValue("-webkit-backdrop-filter"),
    position: style.position,
    display: style.display,
    radius: style.borderTopLeftRadius,
    centred:
      content !== undefined &&
      Math.abs(content.left + content.width / 2 - (box.left + box.width / 2)) < 2 &&
      Math.abs(content.top + content.height / 2 - (box.top + box.height / 2)) < 2,
  };
}

describe("Overlay in a freshly hydrated page", () => {
  test("the overlay darkens the sample when shown and each prop changes it, checked with the prop off and then on", async ({
    browser,
    screen,
  }) => {
    await focusOn(browser, "overlay", "Overlay");
    const look = async () => {
      const found = await browser.evaluate(lookOfOverlay);
      return { ...found, background: channelsOf(found.background) };
    };
    const toggle = (name: string) => screen.getByRole("button", { name }).click();
    const turnOn = async (name: string, check: string, expectBefore: () => Promise<void>) => {
      await caption(browser, "Overlay", `${name}: before (off). ${check}`);
      await expectBefore();
      await toggle(name);
      await caption(browser, "Overlay", `${name}: after (on). ${check}`);
    };

    await caption(
      browser,
      "Overlay",
      "Overlay: before (shown). It darkens the sample: black at 0.6.",
    );
    const plain = await look();
    expect(plain.present).toBe(true);
    expect(plain.background).toBe("0 0 0 / 0.6");
    expect(plain.position).toBe("absolute");

    await toggle("Overlay");
    await caption(browser, "Overlay", "Overlay: after (hidden). The stripes are bright.");
    expect((await look()).present).toBe(false);

    await toggle("Overlay");
    await caption(
      browser,
      "Overlay",
      "Overlay: before the props below (shown again, black at 0.6).",
    );
    expect((await look()).present).toBe(true);

    await turnOn("Dim to 0.9", "The overlay gets darker: 0.9.", async () =>
      expect((await look()).background).toBe("0 0 0 / 0.6"),
    );
    expect((await look()).background).toBe("0 0 0 / 0.9");
    await toggle("Dim to 0.9");

    await turnOn("Red colour", "The overlay turns red.", async () =>
      expect((await look()).background).toBe("0 0 0 / 0.6"),
    );
    expect((await look()).background).toBe("255 0 0 / 0.6");
    await toggle("Red colour");

    await turnOn("Blur the page behind", "The text behind blurs.", async () =>
      expect((await look()).filter).not.toContain("blur"),
    );
    expect((await look()).filter).toContain("blur(6px)");
    await toggle("Blur the page behind");

    await turnOn("Gradient", "A gradient replaces the flat colour.", async () => {
      const before = await look();
      expect(before.image).toBe("none");
    });
    const graded = await look();
    expect(graded.image).toContain("linear-gradient");
    expect(graded.background).toBe("0 0 0 / 0");
    await toggle("Gradient");

    await turnOn("Centre the content", "The content moves to the middle.", async () =>
      expect((await look()).centred).toBe(false),
    );
    expect((await look()).centred).toBe(true);
    await toggle("Centre the content");

    await turnOn("Rounded corners", "The corners round.", async () =>
      expect((await look()).radius).toBe("0px"),
    );
    expect((await look()).radius).not.toBe("0px");
    await toggle("Rounded corners");

    await turnOn("Fixed", "The overlay is position: fixed, held inside the sample.", async () =>
      expect((await look()).position).toBe("absolute"),
    );
    expect((await look()).position).toBe("fixed");
    await toggle("Fixed");
  });

  test("an overlay half as wide keeps its padding inside that width, and an overlay inside one with a gradient shows its own colour at its own z-index", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "overlay", "Overlay");
    const section = inSection(playwrightPage(hydrated), "overlay");
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const { width: sampleWidth } = await sizeOf(section.getByTestId("overlay-sample"));
    const look = (testId: string) =>
      section.getByTestId(testId).evaluate((overlay) => {
        const style = getComputedStyle(overlay);
        return {
          padding: style.paddingLeft,
          image: style.backgroundImage,
          background: style.backgroundColor,
          zIndex: style.zIndex,
        };
      });

    await caption(browser, "Overlay", "Before: the overlay covers the whole sample.");
    expect((await sizeOf(section.getByTestId("overlay-live"))).width).toBe(sampleWidth);

    await toggle("Half as wide, with padding");
    await caption(
      browser,
      "Overlay",
      "After: w 50% with padding. The overlay ends at the middle of the sample.",
    );
    const half = await look("overlay-live");
    expect(half.padding).toBe("20px");
    expect((await sizeOf(section.getByTestId("overlay-live"))).width).toBeCloseTo(
      sampleWidth / 2,
      1,
    );
    await toggle("Half as wide, with padding");

    await toggle("Gradient");
    await caption(browser, "Overlay", "Before: one overlay with a gradient.");
    expect((await look("overlay-live")).image).toContain("linear-gradient");
    expect(await section.getByTestId("overlay-inner").count()).toBe(0);

    await toggle("A green overlay inside");
    await caption(
      browser,
      "Overlay",
      "After: an overlay with a green colour inside it. The left half is a flat green, with no gradient of its own.",
    );
    const inner = await look("overlay-inner");
    expect(inner.image).toBe("none");
    expect(channelsOf(inner.background)).toBe("0 128 0 / 0.6");
    expect(inner.zIndex).toBe("200");
  });
});
