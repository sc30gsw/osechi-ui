import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { colourVariantsNames } from "#/src/sections/colour-variants-setups.ts";
import { listHooksNames } from "#/src/sections/list-hooks-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "Pagination";
const test = base.extend(showsOnly("../src/sections/PaginationSection.tsx"));
const { previous, next } = listHooksNames;
const { yellow } = colourVariantsNames;

type Setting = {
  readonly name: string;
  readonly before: string;
  readonly after: string;
  readonly reads: () => Promise<unknown>;
  readonly from: unknown;
  readonly to: unknown;
  readonly stays?: true;
};

describe("Pagination in a freshly hydrated page", () => {
  test("a press moves the page, focus goes to the active page at each end, and each setting changes the pagination", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "pagination", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "pagination");
    const results = section.getByRole("navigation", { name: "Search results", exact: true });
    const control = (name: string) => results.getByRole("button", { name, exact: true });
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const drawn = () =>
      results.evaluate((nav) =>
        [...nav.querySelectorAll('button, a, [aria-hidden="true"]:not(svg)')]
          .filter((each) => each.checkVisibility())
          .map((each) => each.getAttribute("aria-label") ?? (each.textContent || "-"))
          .join(" "),
      );
    const active = () =>
      results.evaluate((nav) => nav.querySelector('[aria-current="page"]')?.textContent);
    const styleOf = (name: string, property: string) =>
      control(name).evaluate(
        (element, wanted) => getComputedStyle(element).getPropertyValue(wanted),
        property,
      );
    const focused = () => page.evaluate(() => document.activeElement?.textContent);

    await caption(browser, component, "Before: page 1 is active, and the previous arrow is off.");
    expect(await drawn()).toBe("Previous page 1 2 3 4 5 - 20 Next page");
    expect(await control(previous).isDisabled()).toBe(true);

    await control("4").click();
    await caption(browser, component, "After a press on 4: page 4 is active, and the arrow is on.");
    await expect.poll(active).toBe("4");
    await section.getByText("Page 4, last arrow: nothing", { exact: true }).waitFor();
    expect(await control(previous).isDisabled()).toBe(false);

    await control(next).focus();
    await page.keyboard.press("Enter");
    await caption(browser, component, "After Enter on the next arrow: page 5, and the app heard.");
    await section.getByText("Page 5, last arrow: next", { exact: true }).waitFor();

    const settings: readonly Setting[] = [
      {
        name: "Edges",
        before: "no first and last arrow.",
        after: "a first and a last arrow.",
        reads: drawn,
        from: "Previous page 1 - 4 5 6 - 20 Next page",
        to: "First page Previous page 1 - 4 5 6 - 20 Next page Last page",
        stays: true,
      },
      {
        name: "No arrows",
        before: "arrows beside the pages.",
        after: "no previous and next arrow.",
        reads: drawn,
        from: "First page Previous page 1 - 4 5 6 - 20 Next page Last page",
        to: "First page 1 - 4 5 6 - 20 Last page",
      },
      {
        name: "No numbers",
        before: "the pages show.",
        after: "only the arrows show.",
        reads: drawn,
        from: "First page Previous page 1 - 4 5 6 - 20 Next page Last page",
        to: "First page Previous page Next page Last page",
      },
      {
        name: "Two siblings",
        before: "one page on each side of 5.",
        after: "two pages on each side, or the start.",
        reads: drawn,
        from: "First page Previous page 1 - 4 5 6 - 20 Next page Last page",
        to: "First page Previous page 1 2 3 4 5 6 7 - 20 Next page Last page",
      },
      {
        name: "Two boundaries",
        before: "one page at each end.",
        after: "two pages at each end.",
        reads: drawn,
        from: "First page Previous page 1 - 4 5 6 - 20 Next page Last page",
        to: "First page Previous page 1 2 3 4 5 6 - 19 20 Next page Last page",
      },
      {
        name: "Start at 5",
        before: "the first page is 1, so the first arrow is on.",
        after: "the first page is 5, so the first arrow is off.",
        reads: () => control("First page").isDisabled(),
        from: false,
        to: true,
      },
      {
        name: "Off",
        before: "every control is on.",
        after: "every control is off.",
        reads: () => styleOf("6", "opacity"),
        from: "1",
        to: "0.5",
      },
      {
        name: "Large",
        before: "a control is 32 pixels high.",
        after: "a control is 44 pixels high.",
        reads: () => styleOf("5", "height"),
        from: "32px",
        to: "44px",
      },
      {
        name: "Square",
        before: "round controls.",
        after: "controls with square corners.",
        reads: async () => Number.parseFloat(await styleOf("5", "border-top-left-radius")),
        from: 24,
        to: 0,
      },
      {
        name: "Wide gap",
        before: "4 pixels between the controls.",
        after: "16 pixels between the controls.",
        reads: () =>
          results.evaluate((nav) => getComputedStyle(nav.firstElementChild ?? nav).columnGap),
        from: "4px",
        to: "16px",
      },
      {
        name: "Own icons",
        before: "the arrows of the library.",
        after: "the app's own arrows and dots.",
        reads: () => results.evaluate((nav) => nav.textContent),
        from: "145620",
        to: "«‹1…456…20›»",
      },
      {
        name: "Right to left",
        before: "the next arrow points right.",
        after: "the next arrow points left, at the other side.",
        reads: () =>
          control(next).evaluate(
            ({ firstElementChild }) =>
              firstElementChild && getComputedStyle(firstElementChild).transform,
          ),
        from: "none",
        to: "matrix(-1, 0, 0, 1, 0, 0)",
      },
      {
        name: "Names in Japanese",
        before: "the arrows have English names.",
        after: "the arrows have the app's Japanese names.",
        reads: drawn,
        from: "First page Previous page 1 - 4 5 6 - 20 Next page Last page",
        to: "最初のページ 前のページ 1 - 4 5 6 - 20 次のページ 最後のページ",
      },
      {
        name: "Links",
        before: "the pages are buttons.",
        after: "the pages are links.",
        reads: () => results.getByRole("link").count(),
        from: 0,
        to: 5,
      },
    ];
    for (const { name, before, after, reads, from, to, stays } of settings) {
      await caption(browser, component, `${name}: before (off), ${before}`);
      await expect.poll(reads).toEqual(from);
      await toggle(name);
      await caption(browser, component, `${name}: after (on), ${after}`);
      await expect.poll(reads).toEqual(to);
      if (stays !== true) await toggle(name);
    }

    await caption(browser, component, "Yellow: before (off), page 5 is a neutral grey.");
    const neutral = await styleOf("5", "background-color");
    await toggle(yellow);
    await caption(browser, component, "Yellow: after (on), page 5 is yellow with dark text.");
    await expect.poll(() => styleOf("5", "background-color")).not.toBe(neutral);
    const darkText = await styleOf("5", "color");
    await toggle("White text");
    await caption(browser, component, "White text: after (on), the text on yellow is white.");
    await expect.poll(() => styleOf("5", "color")).not.toBe(darkText);
    await toggle("White text");
    await toggle(yellow);

    await control("Last page").focus();
    await page.keyboard.press("Enter");
    await caption(
      browser,
      component,
      "After Enter on the last arrow: it is off, page 20 has focus.",
    );
    await section.getByText("Page 20, last arrow: last", { exact: true }).waitFor();
    await expect.poll(focused).toBe("20");
    await control("First page").focus();
    await page.keyboard.press("Enter");
    await caption(
      browser,
      component,
      "After Enter on the first arrow: it is off, page 1 has focus.",
    );
    await section.getByText("Page 1, last arrow: first", { exact: true }).waitFor();
    await expect.poll(focused).toBe("1");

    const label = (text: string) => results.getByText(text, { exact: true });
    await caption(browser, component, "Narrow: before (off), the pages show.");
    expect(await label("Page 1 of 20").count()).toBe(0);
    await toggle("Narrow");
    await caption(browser, component, "Narrow: after (on), a label shows in place of the pages.");
    await label("Page 1 of 20").waitFor();
    expect(await drawn()).toBe("First page Previous page Next page Last page");
    await toggle("Own label");
    await caption(browser, component, "Own label: after (on), the label is the app's text.");
    await label("1 / 20").waitFor();
    await toggle("Narrow");

    await toggle("One page");
    await caption(browser, component, "One page: before, the one page shows.");
    await expect.poll(drawn).toBe("First page Previous page 1 Next page Last page");
    await toggle("Hide one page");
    await caption(browser, component, "Hide one page: after (on), nothing shows.");
    await results.waitFor({ state: "detached" });
  });

  test("a controller moves two readers at once, and composed parts swap their pages for a label", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "pagination", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "pagination");
    const chapters = section.getByRole("navigation", { name: "Chapters", exact: true });
    const steps = section.getByRole("navigation", { name: "Steps", exact: true });

    await caption(browser, component, "Controller, before: chapter 2 in the text and the pages.");
    await section.getByText("Chapter 2", { exact: true }).waitFor();
    await chapters.getByRole("button", { name: next, exact: true }).click();
    await caption(
      browser,
      component,
      "After a press: chapter 3 in both, and the next arrow is off.",
    );
    await section.getByText("Chapter 3", { exact: true }).waitFor();
    expect(await chapters.getByRole("button", { name: next, exact: true }).isDisabled()).toBe(true);

    await caption(browser, component, "Composed parts, before: the label says page 1 of 3.");
    await steps.getByText("Page 1 of 3", { exact: true }).waitFor();
    await steps.getByRole("button", { name: "Finish", exact: true }).click();
    await caption(
      browser,
      component,
      "After a press on Finish: page 3 of 3, and Finish is active.",
    );
    await steps.getByText("Page 3 of 3", { exact: true }).waitFor();
    await steps.locator('[aria-current="page"]').getByText("Finish", { exact: true }).waitFor();

    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const albums = section.getByRole("navigation", { name: "Albums", exact: true });
    const finish = steps.getByRole("button", { name: "Finish", exact: true });
    await caption(browser, component, "Parts, before: their own icons, their own text, and on.");
    expect(await albums.textContent()).toBe("19101120");
    expect(await albums.locator("b").count()).toBe(5);
    expect(await finish.isDisabled()).toBe(false);
    await toggle("Own icons");
    await caption(browser, component, "Own icons: after (on), the app's arrow and dots in parts.");
    await expect.poll(() => albums.textContent()).toBe("1…91011…20");
    await steps.getByText("«", { exact: true }).waitFor();
    await steps.getByText("…", { exact: true }).waitFor();
    await toggle("Own label");
    await caption(browser, component, "Own label: after (on), the part says 3 / 3.");
    await steps.getByText("3 / 3", { exact: true }).waitFor();
    await toggle("Off");
    await caption(browser, component, "Off: after (on), Finish and the first arrow are off.");
    await expect.poll(() => finish.isDisabled()).toBe(true);
    expect(await steps.getByRole("button", { name: "First page", exact: true }).isDisabled()).toBe(
      true,
    );
  });
});
