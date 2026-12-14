import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test } from "#/tests/support/e2e-playground.ts";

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
});
