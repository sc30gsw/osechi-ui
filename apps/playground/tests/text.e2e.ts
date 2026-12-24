import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { textSectionId, type TextToggle } from "#/src/sections/text-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/TextSection.tsx"));

const component = "Text";

const plain = {
  tag: "p",
  font: "16px",
  line: "1.5",
  weight: "400",
  lines: "many",
  direction: "ltr",
  image: "none",
  wrap: "wrap",
};

type Look = typeof plain;

const changes: readonly {
  readonly toggle: TextToggle;
  readonly shows: string;
  readonly look: Partial<Look>;
}[] = [
  {
    toggle: "Size xl",
    shows: "The letters and the line height grow.",
    look: { font: "20px", line: "1.4" },
  },
  {
    toggle: "Cut at the end",
    shows: "The text stays on one line and ends with an ellipsis.",
    look: { lines: "single", wrap: "nowrap" },
  },
  {
    toggle: "Cut at the start",
    shows: "The text stays on one line, and the ellipsis stands at its start.",
    look: { lines: "single", direction: "rtl", wrap: "nowrap" },
  },
  {
    toggle: "Clamp to two lines",
    shows: "The text ends with an ellipsis after two lines.",
    look: { lines: "double" },
  },
  {
    toggle: "Inline",
    shows: "The lines stand as close as the letters are high.",
    look: { line: "1" },
  },
  {
    toggle: "Inherit from the box",
    shows: "The text takes the serif font, the size and the weight of the box around it.",
    look: { font: "22px", line: "1.818", weight: "700" },
  },
  {
    toggle: "Gradient",
    shows: "The letters turn from red to blue.",
    look: { image: "linear-gradient" },
  },
  {
    toggle: "Balance the lines",
    shows: "The lines take about the same width.",
    look: { wrap: "balance" },
  },
  {
    toggle: "As a span",
    shows: "The element turns from a p into a span.",
    look: { tag: "span" },
  },
];

describe("a Text in a narrow box", () => {
  test("changes its look with each prop, checked with the prop off, on, and off again", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, textSectionId, component);
    const section = inSection(playwrightPage(hydrated), textSectionId);
    const look = () =>
      section.getByTestId("text-live").evaluate((text): Look => {
        const style = getComputedStyle(text);
        const lineHeight = Number.parseFloat(style.lineHeight);
        const range = document.createRange();
        range.selectNodeContents(text);
        const height =
          text.localName === "p"
            ? text.getBoundingClientRect().height
            : new Set([...range.getClientRects()].map(({ top }) => top)).size * lineHeight;
        return {
          tag: text.localName,
          font: style.fontSize,
          line: `${Number((lineHeight / Number.parseFloat(style.fontSize)).toFixed(3))}`,
          weight: style.fontWeight,
          lines: ["empty", "single", "double"][Math.round(height / lineHeight)] ?? "many",
          direction: style.direction,
          image: style.backgroundImage.replace(/\(.*/s, ""),
          wrap: style.textWrap,
        };
      });

    for (const change of changes) {
      const button = section.getByRole("button", { name: change.toggle, exact: true });
      await caption(browser, component, `${change.toggle}: before (off).`);
      expect(await look()).toEqual(plain);
      await button.click();
      await caption(browser, component, `${change.toggle}: after (on). ${change.shows}`);
      expect(await look()).toEqual({ ...plain, ...change.look });
      await button.click();
    }
    expect(await look()).toEqual(plain);
  });

  test("cuts at the start by the dir of the page, whatever its language", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, textSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, textSectionId);
    const cut = () =>
      section.getByTestId("text-live").evaluate((text) => {
        const { direction, textAlign } = getComputedStyle(text);
        return { direction, textAlign };
      });
    const writePage = (written: { dir: string; lang: string }) =>
      page.evaluate((attributes) => Object.assign(document.documentElement, attributes), written);
    const cutOnTheLeft = { direction: "rtl", textAlign: "end" };
    const cutOnTheRight = { direction: "ltr", textAlign: "start" };

    await section.getByRole("button", { name: "Cut at the start", exact: true }).click();
    await caption(browser, component, "Before: a left to right page. The ellipsis is on the left.");
    expect(await cut()).toEqual(cutOnTheLeft);

    await writePage({ dir: "rtl", lang: "en" });
    await caption(browser, component, 'After dir="rtl" on the page: the ellipsis is on the right.');
    expect(await cut()).toEqual(cutOnTheRight);

    await writePage({ dir: "ltr", lang: "ar" });
    await caption(
      browser,
      component,
      'After dir="ltr" on an Arabic page: the ellipsis is on the left again.',
    );
    expect(await cut()).toEqual(cutOnTheLeft);
  });
});
