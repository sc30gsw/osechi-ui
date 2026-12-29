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
  test("moves its icon, drops the parts that hold nothing, and loses its line when it is unstyled", async ({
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
          icon: icon === null ? undefined : Number.parseFloat(getComputedStyle(icon).fontSize),
          iconColour: icon === null ? undefined : getComputedStyle(icon).color,
          circle: icon === null ? undefined : getComputedStyle(icon).backgroundColor,
          height: Math.round(quote.getBoundingClientRect().height),
        };
      });

    await caption(browser, component, "Before: the quote has an icon of 24 px and a source.");
    const first = await drawn();
    expect(first).toMatchObject({
      text: `❝${blockquoteText}A cook in Kyoto`,
      line: "0px",
      icon: 24,
    });

    await flip("Large icon");
    await caption(browser, component, "After: iconSize is 48, so the icon is twice as large.");
    expect((await drawn()).icon).toBe(48);

    await flip("Red");
    await caption(browser, component, "After: color is red. The icon takes it.");
    const red = await drawn();
    expect(red.iconColour).not.toBe(first.iconColour);

    await flip("Icon on the line");
    await caption(
      browser,
      component,
      "After: iconPosition is line. The icon is in a circle on the middle of the side line.",
    );
    const onTheLine = await drawn();
    expect(onTheLine).toMatchObject({ line: "4px" });
    expect(onTheLine.circle).not.toBe(red.circle);

    await flip("Icon on top");
    await caption(browser, component, "After: iconPosition is top. The icon is above the quote.");
    const onTop = await drawn();
    expect(onTop).toMatchObject({ line: "4px", circle: red.circle });
    expect(onTop.height).toBeGreaterThan(red.height);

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
      "After: no icon and no source are given, so the quote is left beside its side line.",
    );
    expect(await drawn()).toMatchObject({ text: blockquoteText, icon: undefined, line: "4px" });

    await flip("Unstyled");
    await caption(browser, component, "After: the quote is unstyled, so its line is gone.");
    expect((await drawn()).line).toBe("0px");
  });
});
