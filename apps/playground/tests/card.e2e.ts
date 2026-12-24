import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { edgesReached } from "#/tests/support/card-edges.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";

const component = "Card";

describe("Card in a freshly hydrated page", () => {
  test("sections reach the card's edges as they come and go, draw lines, take the card's padding, turn into a row and show the focus ring, and the card gains a shadow and a border", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "card", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "card");
    const reached = (id: string) => section.getByTestId(id).evaluate(edgesReached);
    const styleOf = (id: string, property: string) =>
      section
        .getByTestId(id)
        .evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();

    await caption(
      browser,
      component,
      "Notice: before (off). The photo is first, so it reaches the top.",
    );
    expect(await reached("card-photo")).toEqual(["top", "right", "left"]);
    await toggle("Notice");
    await caption(
      browser,
      component,
      "Notice: after (on). The notice is first now and takes the top; the photo keeps the sides.",
    );
    expect(await reached("card-notice")).toEqual(["top", "right", "left"]);
    expect(await reached("card-photo")).toEqual(["right", "left"]);

    await caption(browser, component, "Photo: before (on). The photo sits under the notice.");
    await toggle("Photo");
    await toggle("Notice");
    await caption(
      browser,
      component,
      "Photo: after (off, with the notice). Only the last section is left, at the bottom.",
    );
    expect(await reached("card-footer")).toEqual(["right", "bottom", "left"]);
    await toggle("Photo");
    expect(await reached("card-photo")).toEqual(["top", "right", "left"]);

    await caption(browser, component, "Lines: before (off). No line between the parts.");
    expect(await styleOf("card-photo", "border-bottom-width")).toBe("0px");
    await toggle("Lines");
    await caption(
      browser,
      component,
      "Lines: after (on). A line above the price, none at the card's edge.",
    );
    expect(await styleOf("card-photo", "border-bottom-width")).toBe("1px");
    expect(await styleOf("card-photo", "border-top-width")).toBe("0px");
    expect(await styleOf("card-footer", "border-top-width")).toBe("1px");
    expect(await styleOf("card-footer", "border-bottom-width")).toBe("0px");

    await caption(browser, component, "Inner padding: before (off). The price touches the edge.");
    expect(await styleOf("card-footer", "padding-left")).toBe("0px");
    await toggle("Inner padding");
    await caption(
      browser,
      component,
      "Inner padding: after (on). The price lines up with the text; the photo keeps the edges.",
    );
    expect(await styleOf("card-footer", "padding-left")).toBe("16px");
    expect(await styleOf("card-photo", "padding-left")).toBe("0px");

    await caption(browser, component, "Wide padding: before (md). 16 pixels around the text.");
    await toggle("Wide padding");
    await caption(
      browser,
      component,
      "Wide padding: after (xl). More space, and the photo still reaches the edges.",
    );
    expect(await styleOf("card-live", "padding-left")).not.toBe("16px");
    expect(await reached("card-photo")).toEqual(["top", "right", "left"]);

    await caption(browser, component, "Row: before (off). The parts stand in a column.");
    await toggle("Row");
    await caption(
      browser,
      component,
      "Row: after (on). The photo is at the left edge and the price at the right.",
    );
    expect(await reached("card-photo")).toEqual(["top", "bottom", "left"]);
    expect(await reached("card-footer")).toEqual(["top", "right", "bottom"]);
    await toggle("Row");

    await caption(browser, component, "Shadow: before (off). The card lies flat on the page.");
    expect(await styleOf("card-live", "box-shadow")).toBe("none");
    await toggle("Shadow");
    await caption(browser, component, "Shadow: after (on). A shadow lifts the card.");
    expect(await styleOf("card-live", "box-shadow")).not.toBe("none");

    await caption(browser, component, "Border: before (off). No line around the card.");
    await toggle("Border");
    await caption(
      browser,
      component,
      "Border: after (on). A line around the card, and the photo stays inside it.",
    );
    expect(await styleOf("card-live", "border-top-width")).toBe("1px");
    expect(await reached("card-photo")).toEqual(["top", "right", "left"]);

    await caption(browser, component, "Focus: before. The photo is a link and shows no ring.");
    expect(await styleOf("card-photo", "outline-style")).toBe("none");
    await section.getByRole("button", { name: "Photo", exact: true }).focus();
    await page.keyboard.press("Shift+Tab");
    await caption(
      browser,
      component,
      "Focus: after Shift+Tab. A ring shows inside the photo, over its positioned content.",
    );
    expect(await styleOf("card-photo", "outline-style")).toBe("solid");
    expect(await styleOf("card-photo", "outline-offset")).toBe("-2px");
    const ring = await section.getByTestId("card-photo").evaluate((element) => {
      const { outlineStyle, zIndex } = getComputedStyle(element, "::after");
      return { outlineStyle, zIndex };
    });
    expect(ring).toEqual({ outlineStyle: "solid", zIndex: "2147483647" });
  });
});
