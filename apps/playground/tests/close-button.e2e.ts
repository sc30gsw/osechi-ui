import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/CloseButtonSection.tsx"));

const sectionId = "close-button";
const component = "CloseButton";

describe("CloseButton in a freshly hydrated page", () => {
  test("a click on an enabled CloseButton counts, and a click on a disabled one does not", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const count = section.getByRole("status");
    const enabled = section.getByRole("button", { name: "Dismiss notification", exact: true });
    const disabled = section.getByRole("button", { name: "Dismiss disabled", exact: true });

    await caption(browser, component, "Before: the first button is enabled. The count reads 0.");
    expect(await count.textContent()).toBe("0");
    await enabled.click();
    await expect.poll(() => count.textContent()).toBe("1");
    await caption(browser, component, "After: one click on the enabled button. The count reads 1.");

    await caption(browser, component, "Before: the third button is disabled. The count reads 1.");
    expect(await disabled.isDisabled()).toBe(true);
    await disabled.click({ force: true });
    await caption(
      browser,
      component,
      "After: one click on the disabled button. The count stays 1.",
    );
    expect(await count.textContent()).toBe("1");
  });

  test("an iconSize of 50% draws the icon at half the button's size", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const button = inSection(playwrightPage(hydrated), sectionId).getByRole("button", {
      name: "Dismiss with a half-size icon",
      exact: true,
    });

    expect((await button.boundingBox())?.width).toBe(44);
    expect((await button.locator("svg").boundingBox())?.width).toBe(22);
    await caption(
      browser,
      component,
      'The button with size="xl" and iconSize="50%" is 44px wide, its icon 22px.',
    );
  });

  test("an iconSize of 2em draws the icon at twice the button's font size", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const button = inSection(playwrightPage(hydrated), sectionId).getByRole("button", {
      name: "Dismiss with a 2em icon",
      exact: true,
    });

    expect((await button.boundingBox())?.width).toBe(44);
    expect((await button.locator("svg").boundingBox())?.width).toBe(32);
    await caption(
      browser,
      component,
      'The last button has size="xl" and iconSize="2em": 44px wide, its icon 32px, inside the button.',
    );
  });

  test("CloseButton renders subtle and transparent variants, handles click, and respects disabled", async ({
    browser,
    screen,
  }) => {
    await focusOn(browser, sectionId, component);
    const closeBtn = screen.getByTestId("close-button-default");
    const transparentBtn = screen.getByTestId("close-button-transparent");
    const disabledBtn = screen.getByTestId("close-button-disabled");
    const count = screen.getByTestId("close-button-count");

    expect(await closeBtn.getAttribute("type")).toBe("button");
    expect(await closeBtn.getAttribute("data-variant")).toBe("subtle");
    expect(await count.textContent()).toBe("0");

    await closeBtn.click();
    await expect.poll(() => count.textContent()).toBe("1");

    expect(await transparentBtn.getAttribute("data-variant")).toBe("transparent");
    expect(await transparentBtn.getAttribute("data-size")).toBe("lg");

    expect(await disabledBtn.getAttribute("disabled")).not.toBeNull();
    expect(await disabledBtn.getAttribute("data-disabled")).not.toBeNull();
  });

  test("a CloseIcon beside text is as wide as its size says and has no name of its own", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, "CloseIcon");
    const section = inSection(playwrightPage(hydrated), sectionId);
    const text = section.getByTestId("close-icon-text");
    const sides = async () => {
      const box = await text.locator("svg").boundingBox();
      return [box?.width, box?.height].map((side = 0) => Math.round(side * 100) / 100);
    };

    expect(await sides()).toEqual([16, 16]);
    expect(await text.getByRole("img").count()).toBe(0);
    await caption(
      browser,
      "CloseIcon",
      'Before (off): size="1em". The cross beside "Closed" is 16px wide.',
    );
    await section.getByRole("button", { name: "Larger close icon", exact: true }).click();
    await expect.poll(sides).toEqual([32, 32]);
    await caption(
      browser,
      "CloseIcon",
      'After (on): size="2em". The cross beside "Closed" is 32px wide.',
    );
  });
});
