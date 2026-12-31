import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/LongTableSection.tsx"));

const component = "Table";
const count = 5000;

describe("Table with 5,000 rows in a freshly hydrated page", () => {
  test("only the rows in view are drawn, each at its place, with its number and its own stripe, under a header that stays", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "long-table", component);
    const section = inSection(playwrightPage(hydrated), "long-table");
    const table = section.getByRole("table");
    const shown = () =>
      table.evaluate((root) => {
        const area = root.closest("[data-scrollarea-viewport]") as HTMLElement;
        const view = area.getBoundingClientRect();
        const header = (root.querySelector("thead") as HTMLElement).getBoundingClientRect();
        const drawn = [...root.querySelectorAll<HTMLElement>("tbody > tr[aria-rowindex]")];
        const inView = drawn.filter((row) => {
          const { top, bottom } = row.getBoundingClientRect();
          return bottom > header.bottom + 1 && top < view.bottom - 1;
        });
        const numberOf = (row: Element | undefined) => Number(row?.firstElementChild?.textContent);
        const filled = drawn.filter(
          (row) => getComputedStyle(row).backgroundColor !== "rgba(0, 0, 0, 0)",
        );
        const [first] = inView;
        const last = inView.at(-1);
        return {
          first: numberOf(first),
          last: numberOf(last),
          drawsFew: drawn.length < 40,
          header: Math.round(header.top - view.top),
          fillsTheView:
            (first?.getBoundingClientRect().top ?? Infinity) <= header.bottom + 1 &&
            (last?.getBoundingClientRect().bottom ?? 0) >= view.bottom - 6,
          namesEachRow: drawn.every((row) => Number(row.ariaRowIndex) === numberOf(row) + 1),
          stripesOddRows: filled.length > 0 && filled.every((row) => numberOf(row) % 2 === 1),
          stripesNoEvenRow: drawn.every((row) => numberOf(row) % 2 === 0 || filled.includes(row)),
        };
      });
    const scrollTo = (top: number) =>
      table.evaluate((root, to) => {
        (root.closest("[data-scrollarea-viewport]") as HTMLElement).scrollTop = to;
      }, top);
    const right = {
      drawsFew: true,
      header: 0,
      fillsTheView: true,
      namesEachRow: true,
      stripesOddRows: true,
      stripesNoEvenRow: true,
    };

    await caption(
      browser,
      component,
      "Before the table scrolls: 5,000 plants, and the page holds the first few rows only.",
    );
    await expect.poll(shown).toMatchObject({ ...right, first: 1 });
    expect(await table.getAttribute("aria-rowcount")).toBe(String(count + 1));

    for (const top of [330, 45_000, 45_045]) {
      await scrollTo(top);
      await expect.poll(shown).toMatchObject(right);
    }
    await caption(
      browser,
      component,
      "After a scroll to the middle: other rows, and each keeps its stripe.",
    );
    expect((await shown()).first).toBeGreaterThan(900);

    await section.getByRole("button", { name: "Show plant 2500", exact: true }).click();
    await expect.poll(shown).toMatchObject({ ...right, first: 2500 });
    await caption(
      browser,
      component,
      "Show plant 2500: after the press, the row is right under the header.",
    );

    await scrollTo(1_000_000);
    await expect.poll(shown).toMatchObject({ ...right, last: count });
    await caption(browser, component, "At the end: the last row, plant 5,000.");
  });
});
