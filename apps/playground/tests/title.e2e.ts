import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { titleSectionId, type TitleToggle } from "#/src/sections/title-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/TitleSection.tsx"));

const component = "Title";

const plain = {
  tag: "h1",
  order: "1",
  font: 36,
  line: 40,
  weight: "600",
  lines: "many",
  wrap: "wrap",
  serif: false,
};

type Look = typeof plain;

const changes: readonly {
  readonly toggle: TitleToggle;
  readonly shows: string;
  readonly look: Partial<Look>;
}[] = [
  {
    toggle: "Order 3",
    shows: "The h1 turns into a smaller h3.",
    look: { tag: "h3", order: "3", font: 24, line: 32 },
  },
  {
    toggle: "Size h4",
    shows: "The h1 stays an h1 and takes the size of an h4.",
    look: { font: 20, line: 28 },
  },
  {
    toggle: "Size 48",
    shows: "The letters grow to 48 pixels, and the lines move apart with them.",
    look: { font: 48, line: 53 },
  },
  {
    toggle: "Clamp to one line",
    shows: "The heading ends with an ellipsis after one line.",
    look: { lines: "single" },
  },
  {
    toggle: "Balance the lines",
    shows: "The lines take about the same width.",
    look: { wrap: "balance" },
  },
  {
    toggle: "Theme the headings",
    shows: "The heading takes the font, the weight and the h1 size of the theme.",
    look: { font: 28, line: 42, weight: "400", serif: true },
  },
];

describe("a Title in a narrow box", () => {
  test("changes its look with each prop and with the theme, checked off, on, and off again", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, titleSectionId, component);
    const section = inSection(playwrightPage(hydrated), titleSectionId);
    const look = () =>
      section.getByTestId("title-live").evaluate((title): Look => {
        const style = getComputedStyle(title);
        const lineHeight = Number.parseFloat(style.lineHeight);
        const lines = Math.round(title.getBoundingClientRect().height / lineHeight);
        return {
          tag: title.localName,
          order: title.getAttribute("data-order") ?? "none",
          font: Number.parseFloat(style.fontSize),
          line: Math.round(lineHeight),
          weight: style.fontWeight,
          lines: lines === 1 ? "single" : "many",
          wrap: style.textWrap,
          serif: style.fontFamily.startsWith("Georgia"),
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
});
