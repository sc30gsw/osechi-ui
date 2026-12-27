import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { inputPartProps, inputPartPropsTestId } from "#/src/sections/input-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/InputSection.tsx"));

const sectionId = "input";

describe("props given to the parts of an input in a freshly hydrated page", () => {
  test("a TextInput's label becomes a larger heading that still names the field, its description, section and root take their props, and each goes back when they are taken away", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, "TextInput");
    const fields = inSection(playwrightPage(hydrated), sectionId).getByTestId(inputPartPropsTestId);
    await fields.evaluate((node) => node.scrollIntoView({ block: "center" }));
    const street = fields.getByRole("textbox", { name: inputPartProps.street, exact: true });
    const heading = fields.getByRole("heading", { name: inputPartProps.street, exact: true });
    const hint = fields.getByText(inputPartProps.streetHint, { exact: true });
    const toggle = fields.getByRole("checkbox", { name: inputPartProps.toggle, exact: true });
    const hintElement = () => hint.evaluate((node) => node.localName);
    const fontStyle = () => hint.evaluate((node) => getComputedStyle(node).fontStyle);

    await caption(browser, "TextInput", "Before: the label, hint and section have no props.");
    expect(await heading.count()).toBe(0);
    expect(await fontStyle()).toBe("normal");
    expect(await hintElement()).toBe("p");

    await toggle.check();
    await expect.poll(() => heading.count()).toBe(1);
    await caption(
      browser,
      "TextInput",
      "After: the label is a larger heading, the hint is larger and italic, the S is bold and the field is indented.",
    );
    expect(await heading.getAttribute("data-size")).toBe("xl");
    expect(await fontStyle()).toBe("italic");
    expect(await hintElement()).toBe("div");
    expect(await street.getAttribute("aria-describedby")).toBe(await hint.getAttribute("id"));
    expect(await street.getAttribute("aria-labelledby")).toBe(await heading.getAttribute("id"));
    expect(await fields.getByTitle(inputPartProps.section, { exact: true }).count()).toBe(1);

    await toggle.uncheck();
    await expect.poll(() => heading.count()).toBe(0);
    await caption(browser, "TextInput", "Taken away: every part looks as before.");
    expect(await fontStyle()).toBe("normal");
    expect(await street.count()).toBe(1);
  });

  test("the id of an Input.Wrapper is its input's, and a press on the label focuses it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, "Input.Wrapper");
    const fields = inSection(playwrightPage(hydrated), sectionId).getByTestId(inputPartPropsTestId);
    await fields.evaluate((node) => node.scrollIntoView({ block: "center" }));
    const postcode = fields.getByRole("textbox", { name: inputPartProps.postcode, exact: true });

    await caption(browser, "Input.Wrapper", "Before: the wrapper has an id, nothing has focus.");
    expect(await postcode.getAttribute("id")).toBe(inputPartProps.postcodeId);
    expect(await fields.locator(`[id="${inputPartProps.postcodeId}"]`).count()).toBe(1);

    await fields.getByText(inputPartProps.postcode, { exact: true }).click();
    await expect
      .poll(() => postcode.evaluate((node) => node === node.ownerDocument.activeElement))
      .toBe(true);
    await caption(browser, "Input.Wrapper", "After: a press on the label focused the input.");
  });
});
