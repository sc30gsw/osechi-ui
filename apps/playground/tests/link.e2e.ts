import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { linkSectionId, type LinkToggle, linkUnderlines } from "#/src/sections/link-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/LinkSection.tsx"));

const component = "Link";

const lines = {
  always: { away: "underline", under: "underline", shows: "The underline stays." },
  hover: { away: "none", under: "underline", shows: "The underline appears." },
  "not-hover": { away: "underline", under: "none", shows: "The underline goes away." },
  never: { away: "none", under: "none", shows: "No underline appears." },
} as const satisfies Record<(typeof linkUnderlines)[number], object>;

const plain = {
  font: "16px",
  weight: "500",
  line: "underline",
  image: "none",
  display: "inline",
  oneLine: false,
};

const changes: readonly {
  readonly toggle: LinkToggle;
  readonly shows: string;
  readonly look: Partial<typeof plain>;
}[] = [
  { toggle: "Size xl", shows: "The letters of the link grow.", look: { font: "20px" } },
  {
    toggle: "Gradient",
    shows: "The letters turn from red to blue, with no underline.",
    look: { line: "none", image: "linear-gradient" },
  },
  {
    toggle: "Clamp to one line",
    shows: "The link stands on a line of its own and ends with an ellipsis.",
    look: { display: "flow-root", oneLine: true },
  },
  {
    toggle: "Inherit from the box",
    shows: "The link takes the bold weight of the text around it.",
    look: { weight: "700" },
  },
];

describe("a Link", () => {
  test("draws its underline under the pointer and away from it as underline says", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, linkSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, linkSectionId);
    for (const underline of linkUnderlines) {
      const link = section.getByTestId(`link-${underline}`);
      const line = () => link.evaluate((node) => getComputedStyle(node).textDecorationLine);
      const { away, under, shows } = lines[underline];
      await page.mouse.move(0, 0);
      await caption(browser, component, `underline="${underline}": the pointer is away.`);
      expect(await line()).toBe(away);
      await link.hover();
      await caption(browser, component, `underline="${underline}": the pointer is on it. ${shows}`);
      expect(await line()).toBe(under);
    }
  });

  test("changes its look with each prop, checked with the prop off, on, and off again", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, linkSectionId, component);
    const section = inSection(playwrightPage(hydrated), linkSectionId);
    const look = () =>
      section.getByTestId("link-live").evaluate((link): typeof plain => {
        const style = getComputedStyle(link);
        return {
          font: style.fontSize,
          weight: style.fontWeight,
          line: style.textDecorationLine,
          image: style.backgroundImage.replace(/\(.*/s, ""),
          display: style.display.replace("-webkit-box", "flow-root"),
          oneLine:
            Math.round(
              link.getBoundingClientRect().height / Number.parseFloat(style.lineHeight),
            ) === 1,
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

  test("shows its focus ring, goes to its address on Enter, and acts as a button when it is one", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, linkSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, linkSectionId);
    const link = section.getByTestId("link-hover");
    const address = () => new URL(page.url()).hash;
    const outline = () => link.evaluate((node) => getComputedStyle(node).outlineStyle);
    await caption(
      browser,
      component,
      "Before: no link has focus, and the address names no section.",
    );
    expect(address()).toBe("");
    expect(await outline()).toBe("none");
    await section.getByTestId("link-always").focus();
    await page.keyboard.press("Tab");
    await caption(browser, component, "Tab moves to the second link, which shows the focus ring.");
    expect(await outline()).toBe("solid");
    await page.keyboard.press("Enter");
    await caption(browser, component, "Enter follows the link: the address names this section.");
    expect(address()).toBe(`#${linkSectionId}`);

    const opened = section.getByTestId("link-opened");
    expect(await opened.textContent()).toBe("Opened 0 times");
    await section.getByRole("button", { name: "Open the guide", exact: true }).click();
    await caption(browser, component, "A link rendered as a button runs its handler.");
    expect(await opened.textContent()).toBe("Opened 1 times");
  });
});
