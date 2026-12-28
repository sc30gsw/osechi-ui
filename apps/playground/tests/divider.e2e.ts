import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/DividerSection.tsx"));

describe("Divider in a freshly hydrated page", () => {
  test("a line separates two ways to sign in, a label names it, and each prop changes how it is drawn", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "divider", "Divider");
    const section = inSection(playwrightPage(hydrated), "divider");
    const divider = section.getByTestId("divider-live");
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const look = () =>
      divider.evaluate((root) => {
        const style = getComputedStyle(root);
        const box = root.getBoundingClientRect();
        const label = root.querySelector(".osechi-Divider-label");
        const side = (pseudo: string) =>
          label !== null && getComputedStyle(label, pseudo).display !== "none";
        return {
          top: style.borderTopWidth,
          start: style.borderInlineStartWidth,
          line: style.borderTopStyle,
          color: style.borderTopColor,
          wide: box.width > box.height,
          before: side("::before"),
          after: side("::after"),
        };
      });

    await caption(
      browser,
      "Divider",
      "Dashed: before (off). A thin solid line runs between the two texts.",
    );
    const plain = await look();
    expect(plain.top).toBe("1px");
    expect(plain.line).toBe("solid");
    await toggle("Dashed");
    await caption(browser, "Divider", "Dashed: after (on). The line is made of dashes.");
    expect((await look()).line).toBe("dashed");
    await toggle("Dashed");

    await caption(browser, "Divider", "Thick: before (off). The line is 1 pixel thick.");
    expect((await look()).top).toBe("1px");
    await toggle("Thick");
    await caption(browser, "Divider", "Thick: after (on). The line is 5 pixels thick.");
    expect((await look()).top).toBe("5px");

    await caption(browser, "Divider", "Dotted: before (off). The thick line is solid.");
    expect((await look()).line).toBe("solid");
    await toggle("Dotted");
    await caption(browser, "Divider", "Dotted: after (on). The line is a row of dots.");
    expect((await look()).line).toBe("dotted");
    await toggle("Dotted");

    await caption(browser, "Divider", "Teal: before (off). The line is grey.");
    expect((await look()).color).toBe(plain.color);
    await toggle("Teal");
    await caption(browser, "Divider", "Teal: after (on). The line is teal.");
    expect((await look()).color).not.toBe(plain.color);

    await caption(
      browser,
      "Divider",
      "Label: before (off). The separator has no text and no name.",
    );
    const named = section.getByRole("separator", { name: "Or continue with", exact: true });
    expect(await named.count()).toBe(0);
    await toggle("Label");
    await caption(
      browser,
      "Divider",
      "Label: after (on). The text sits in the middle and names the separator.",
    );
    expect(await named.count()).toBe(1);
    expect(await look()).toMatchObject({ before: true, after: true });

    await caption(
      browser,
      "Divider",
      "Label on the left: before (off). The line runs on both sides of the label.",
    );
    await toggle("Label on the left");
    await caption(
      browser,
      "Divider",
      "Label on the left: after (on). The line runs only after the label.",
    );
    expect(await look()).toMatchObject({ before: false, after: true });
    await toggle("Label on the left");

    await caption(
      browser,
      "Divider",
      "Label on the right: before (off). The line runs on both sides of the label.",
    );
    expect(await look()).toMatchObject({ before: true, after: true });
    await toggle("Label on the right");
    await caption(
      browser,
      "Divider",
      "Label on the right: after (on). The line runs only before the label.",
    );
    expect(await look()).toMatchObject({ before: true, after: false });
    await toggle("Label on the right");
    await toggle("Label");

    await caption(
      browser,
      "Divider",
      "Upright: before (off). The line runs across, between two rows.",
    );
    expect((await look()).wide).toBe(true);
    expect(await divider.getAttribute("aria-orientation")).toBe("horizontal");
    await toggle("Upright");
    await caption(
      browser,
      "Divider",
      "Upright: after (on). The texts sit side by side with an upright line between.",
    );
    const upright = await look();
    expect(upright.wide).toBe(false);
    expect(upright.start).toBe("5px");
    expect(await divider.getAttribute("aria-orientation")).toBe("vertical");

    await toggle("Label");
    await caption(
      browser,
      "Divider",
      "Upright, with Label on: the upright line stays, and shows no label.",
    );
    expect(await divider.textContent()).toBe("");
    expect(await named.count()).toBe(0);
    expect((await look()).start).toBe("5px");
  });

  test("a link on the line takes the focus, and its line is no separator", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "divider", "Divider");
    const page = playwrightPage(hydrated);
    const line = inSection(page, "divider").getByTestId("divider-with-link");
    const link = line.getByRole("link", { name: "Other ways to sign in", exact: true });

    expect(await line.getAttribute("role")).toBe("presentation");
    await caption(browser, "Divider", "A link on the line: before it is followed.");
    await link.focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#divider");
    await caption(browser, "Divider", "A link on the line: after Enter, the address names it.");
  });
});
