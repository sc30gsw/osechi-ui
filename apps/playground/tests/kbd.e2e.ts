import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { kbdSectionId } from "#/src/sections/kbd-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/KbdSection.tsx"));

const component = "Kbd";

describe("the keys of a shortcut", () => {
  test("grow with their size, and lose their key look when they are unstyled", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, kbdSectionId, component);
    const section = inSection(playwrightPage(hydrated), kbdSectionId);
    const key = section.getByText("Page Down", { exact: true });
    const drawn = () =>
      key.evaluate((node) => {
        const { height, boxShadow } = getComputedStyle(node);
        return {
          tag: node.localName,
          height: Math.round(Number.parseFloat(height)),
          edged: boxShadow !== "none",
        };
      });

    await caption(browser, component, "Before: size is not given, so each key is 24px high.");
    expect(await drawn()).toEqual({ tag: "kbd", height: 24, edged: true });

    await section.getByRole("button", { name: "Show the largest size", exact: true }).click();
    await caption(
      browser,
      component,
      "After: size is xl. The text, the height and the padding of each key grow together.",
    );
    const large = await drawn();
    expect(large.height).toBeGreaterThan(34);

    await section.getByRole("button", { name: "Show the default size", exact: true }).click();
    await caption(browser, component, "Before: the keys have the look of a key again.");
    expect((await drawn()).height).toBe(24);

    await section.getByRole("button", { name: "Unstyle the keys", exact: true }).click();
    await caption(
      browser,
      component,
      "After: unstyled is on. The background and the edges are gone, and the browser's own text for a key is left.",
    );
    expect((await drawn()).edged).toBe(false);
  });
});
