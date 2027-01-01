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
  test("only the rows in view are drawn, each at its place, with its number and its own stripe, under a header that stays, and one scroll reaches the end", async ({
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
          showsLastWhole: (last?.getBoundingClientRect().bottom ?? Infinity) <= view.bottom + 1,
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

    const rowOf = (plant: number) => table.locator(`tr[aria-rowindex="${plant + 1}"]`);
    const show = (name: string) => section.getByRole("button", { name, exact: true });
    const area = section.getByTestId("long-table");
    const scrolled = { image: "scrolled", parts: [area, table.locator("thead")] };
    const asked = { image: "plant-2500", parts: [area, rowOf(2500), show("Show plant 2500")] };
    const end = { image: "scroll-to-end", parts: [area, rowOf(count)] };
    const last = { image: "last-row", parts: [area, rowOf(count), show("Show the last plant")] };

    await caption(
      browser,
      component,
      "動かす前：表は 5,000 行。ページにあるのは最初の数行だけ。",
      scrolled,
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
      "途中まで送った後：別の行が出て、見出しと 1 行おきの色はそのまま。",
      scrolled,
    );
    expect((await shown()).first).toBeGreaterThan(700);

    await caption(browser, component, "「Show plant 2500」を押す前：2,500 行目は見えない。", asked);
    await show("Show plant 2500").click();
    await expect.poll(shown).toMatchObject({ ...right, first: 2500 });
    await caption(browser, component, "押した後：2,500 行目が見出しのすぐ下にある。", asked);

    await scrollTo(0);
    await expect.poll(shown).toMatchObject({ ...right, first: 1 });
    await caption(browser, component, "一番下へ送る前：先頭の行が見える。", end);
    await scrollTo(1_000_000);
    await expect.poll(shown).toMatchObject({ ...right, last: count, showsLastWhole: true });
    await caption(browser, component, "一度送った後：最後の 5,000 行目まで全部見える。", end);

    await scrollTo(0);
    await expect.poll(shown).toMatchObject({ ...right, first: 1 });
    await caption(
      browser,
      component,
      "「Show the last plant」を押す前：最後の行は見えない。",
      last,
    );
    await show("Show the last plant").click();
    await expect.poll(shown).toMatchObject({ ...right, last: count, showsLastWhole: true });
    await caption(browser, component, "押した後：最後の行が全部見える。", last);
  });
});
