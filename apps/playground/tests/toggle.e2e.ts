import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/ToggleSection.tsx"));

const sectionId = "toggle";
const component = "Toggle";

describe("Toggle in a freshly hydrated page", () => {
  test("a click, Enter and Space each turn an uncontrolled Toggle over", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const bold = section.getByRole("button", { name: "Bold", exact: true });
    const asked = section.getByRole("status", { name: "Last asked", exact: true });
    const pressed = () => bold.getAttribute("aria-pressed");
    const background = () => bold.evaluate((root) => getComputedStyle(root).backgroundColor);
    const off = await background();

    expect(await pressed()).toBe("false");
    await caption(browser, component, 'Before: "B" is off, on a grey background.');
    await bold.click();
    await expect.poll(pressed).toBe("true");
    expect(await asked.textContent()).toBe("on");
    await expect.poll(background).not.toBe(off);
    await caption(browser, component, 'After: one click. "B" is on, in the accent colour.');

    await bold.focus();
    await bold.press("Enter");
    await expect.poll(pressed).toBe("false");
    await caption(browser, component, 'Enter on "B" turns it off.');
    await bold.press("Space");
    await expect.poll(pressed).toBe("true");
    await caption(browser, component, 'Space on "B" turns it on.');
  });

  test("a controlled Toggle changes only when its owner does", async ({ browser, hydrated }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const mute = section.getByRole("button", { name: "Mute", exact: true });
    const sound = section.getByRole("status", { name: "Sound", exact: true });
    const pressed = () => mute.getAttribute("aria-pressed");

    await caption(browser, component, 'Before: "Mute" is off and the app reads "playing".');
    await mute.click();
    await expect.poll(pressed).toBe("true");
    expect(await sound.textContent()).toBe("muted");
    await caption(browser, component, 'After: one click. "Mute" is on and the app reads "muted".');

    await section.getByRole("button", { name: "Refuse changes", exact: true }).click();
    await mute.click();
    await caption(browser, component, 'The app refuses changes: a click leaves "Mute" on.');
    expect(await pressed()).toBe("true");
    expect(await sound.textContent()).toBe("muted");
  });

  test("a disabled Toggle takes no click, as a button and as a link", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const bold = section.getByRole("button", { name: "Bold", exact: true });
    const follow = section.getByRole("button", { name: "Follow", exact: true });
    const states = async () => [
      await bold.getAttribute("aria-pressed"),
      await follow.getAttribute("aria-pressed"),
    ];

    await caption(browser, component, 'Before: "B" and the link "Follow" take clicks.');
    await bold.click();
    await follow.click();
    await expect.poll(states).toEqual(["true", "true"]);
    await section.getByRole("button", { name: "Disabled", exact: true }).click();
    await expect.poll(() => bold.isDisabled()).toBe(true);
    expect(await follow.getAttribute("tabindex")).toBe("-1");
    await bold.click({ force: true });
    await follow.click({ force: true });
    await caption(browser, component, "After: disabled. A click on each changes nothing.");
    expect(await states()).toEqual(["true", "true"]);
  });

  test("autoWidth makes a square Toggle as wide as its content and its padding", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const bold = section.getByRole("button", { name: "Bold", exact: true });
    const shape = async () => {
      const { width, height } = await sizeOf(bold);
      return [width === height, height];
    };

    expect(await shape()).toEqual([true, 36]);
    await caption(browser, component, 'Before (off): "B" is a square of 36px.');
    await section.getByRole("button", { name: "Auto width", exact: true }).click();
    await expect.poll(shape).toEqual([false, 36]);
    await caption(browser, component, 'After (on): autoWidth. "B" is wider, still 36px high.');
  });

  test("the filled variant paints an active Toggle solid", async ({ browser, hydrated }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const red = section.getByRole("button", { name: "red", exact: true });
    const background = () => red.evaluate((root) => getComputedStyle(root).backgroundColor);
    const light = await background();

    await caption(browser, component, 'Before (off): variant="light" tints each active Toggle.');
    await section.getByRole("button", { name: "Filled", exact: true }).click();
    await expect.poll(background).not.toBe(light);
    await caption(browser, component, 'After (on): variant="filled" paints each solid.');
  });
});
