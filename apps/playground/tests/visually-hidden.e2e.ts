import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { visuallyHiddenSectionId } from "#/src/sections/visually-hidden-setups.ts";
import { sizeOf } from "#/tests/support/size-of.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/VisuallyHiddenSection.tsx"));

const component = "VisuallyHidden";

describe("an icon button with a VisuallyHidden label", () => {
  test("is found by its label's name while the label takes one pixel, and shows the label when it is unstyled", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, visuallyHiddenSectionId, component);
    const section = inSection(playwrightPage(hydrated), visuallyHiddenSectionId);
    const widthOf = async (label: string) =>
      (await sizeOf(section.getByText(label, { exact: true }))).width;

    await caption(
      browser,
      component,
      "Before: the second button's label is unstyled, so its text shows beside the heart.",
    );
    expect(await widthOf("Like post, shown")).toBeGreaterThan(1);

    await caption(
      browser,
      component,
      "After: the first button's label is hidden, so only the heart shows. Its name is still Like post, and the test finds and focuses it by that name.",
    );
    const named = section.getByRole("button", { name: "Like post", exact: true });
    await named.focus();
    expect(await named.count()).toBe(1);
    expect(await widthOf("Like post")).toBe(1);
    await caption(browser, component, "The button named Like post holds focus.");
    expect(await named.evaluate((node) => node === document.activeElement)).toBe(true);
  });
});
