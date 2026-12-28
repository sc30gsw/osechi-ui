import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  blockquoteSectionId,
  blockquoteText,
  type blockquoteToggles,
} from "#/src/sections/blockquote-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/BlockquoteSection.tsx"));

const component = "Blockquote";

describe("a quote with an icon and a source", () => {
  test("changes its icon and its line, drops the parts that hold nothing, and loses its line when it is unstyled", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, blockquoteSectionId, component);
    const section = inSection(playwrightPage(hydrated), blockquoteSectionId);
    const flip = (name: (typeof blockquoteToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    const drawn = () =>
      section.locator("blockquote").evaluate((quote) => {
        const style = getComputedStyle(quote);
        const icon = quote.querySelector("span");
        return {
          text: quote.textContent,
          line: style.borderInlineStartWidth,
          wrap: style.textWrap,
          colour: style.borderInlineStartColor,
          icon: icon === null ? undefined : Number.parseFloat(getComputedStyle(icon).fontSize),
          iconColour: icon === null ? undefined : getComputedStyle(icon).color,
        };
      });

    await caption(browser, component, "Before: the quote has an icon of 24 px and a source.");
    const first = await drawn();
    expect(first).toMatchObject({
      text: `❝${blockquoteText}A cook in Kyoto`,
      line: "4px",
      icon: 24,
    });

    await flip("Large icon");
    await caption(browser, component, "After: iconSize is 48, so the icon is twice as large.");
    expect((await drawn()).icon).toBe(48);

    await flip("Red");
    await caption(browser, component, "After: color is red. The line and the icon take it.");
    const red = await drawn();
    expect(red.colour).not.toBe(first.colour);
    expect(red.iconColour).not.toBe(first.iconColour);

    await flip("Balanced lines");
    await caption(
      browser,
      component,
      "After: textWrap is balance, so the lines are about as wide.",
    );

    expect((await drawn()).wrap).toBe("balance");

    await flip("Icon");
    await flip("Source");
    await caption(
      browser,
      component,
      "After: no icon and no source are given, so only the quote is left.",
    );
    expect(await drawn()).toMatchObject({ text: blockquoteText, icon: undefined });

    await flip("Unstyled");
    await caption(browser, component, "After: the quote is unstyled, so its line is gone.");
    expect((await drawn()).line).toBe("0px");
  });
});
