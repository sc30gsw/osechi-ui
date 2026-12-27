import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { unstyledButtonSectionId } from "#/src/sections/unstyled-button-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/UnstyledButtonSection.tsx"));

const component = "UnstyledButton";

describe("an UnstyledButton in the UnstyledButton section", () => {
  test("takes the font around it, keeps a padded link at its width, submits a form only with type=submit, and names its root in UnstyledButton.classes", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, unstyledButtonSectionId, component);
    const section = inSection(playwrightPage(hydrated), unstyledButtonSectionId);
    const fontOf = (testId: string) =>
      section.getByTestId(testId).evaluate((root) => {
        const { fontWeight, fontStyle, fontSize } = getComputedStyle(root);
        return { fontWeight, fontStyle, fontSize };
      });

    await caption(
      browser,
      component,
      "Before: a button in plain text. Its font weight is 400 and its style is normal.",
    );
    expect(await fontOf("unstyled-button-default")).toEqual({
      fontWeight: "400",
      fontStyle: "normal",
      fontSize: "16px",
    });

    await caption(
      browser,
      component,
      "After: a button inside bold italic text. It is bold and italic too, at its own 16px.",
    );
    expect(await fontOf("unstyled-button-in-text")).toEqual({
      fontWeight: "700",
      fontStyle: "italic",
      fontSize: "16px",
    });

    await caption(
      browser,
      component,
      "The grey link has a width of 200px and a padding of 1rem. Its padding counts inside the 200px.",
    );
    const paddedLink = section.getByTestId("unstyled-button-padded-link");
    expect(
      await paddedLink.evaluate((root) => getComputedStyle(root).backgroundColor),
      "the grey box is painted",
    ).not.toBe("rgba(0, 0, 0, 0)");
    expect((await sizeOf(paddedLink)).width).toBe(200);

    const submits = section.getByTestId("unstyled-button-submits");
    await section.getByRole("button", { name: "Leave the form", exact: true }).click();
    await caption(
      browser,
      component,
      'Before: "Leave the form" was clicked. It has no type, so it renders type="button" and the count of submits stays 0.',
    );
    expect(await submits.textContent()).toBe("Submits: 0");

    await section.getByRole("button", { name: "Submit the form", exact: true }).click();
    await expect.poll(() => submits.textContent()).toBe("Submits: 1");
    await caption(
      browser,
      component,
      'After: "Submit the form" was clicked. It has type="submit", so the count of submits is 1.',
    );

    await caption(
      browser,
      component,
      "UnstyledButton.classes.root names the root's stable class, and it selects the six UnstyledButtons here.",
    );
    const stable = await section.locator("code").textContent();
    expect(stable).toBe("osechi-UnstyledButton-root");
    expect(await section.locator(`.${stable}`).count()).toBe(6);
  });
});
