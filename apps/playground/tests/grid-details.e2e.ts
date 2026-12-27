import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  type gridDetails,
  gridDetailsNames,
  gridDetailsSectionId,
} from "#/src/sections/grid-details-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { styleOf } from "#/tests/support/style-of.ts";

const test = base.extend(showsOnly("../src/sections/GridDetailsSection.tsx"));

describe("the details of the grids of the playground", () => {
  test("a grid takes a gap between its columns and a place for one column, a column with no span takes the whole row, and a simple grid fills its row and takes a height for its rows", async ({
    browser,
    hydrated,
  }) => {
    const component = "Grid and SimpleGrid";
    await focusOn(browser, gridDetailsSectionId, component);
    const section = inSection(playwrightPage(hydrated), gridDetailsSectionId);
    const part = (name: string) => section.getByText(name, { exact: true });
    const flip = (name: (typeof gridDetails)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    const place = async (name: string) => {
      const found = await part(name).boundingBox();
      if (found === null) throw new Error(`${name} is not on the page.`);
      return found;
    };
    const low = () => place(gridDetailsNames.low);
    const tall = () => place(gridDetailsNames.tall);
    const gap = async () => Math.round((await tall()).x - (await low()).x - (await low()).width);

    expect(await gap()).toBe(8);
    await caption(browser, component, "Column gap: before. It is 8 pixels.");
    await flip("Widen the columns' gaps");
    await expect.poll(gap).toBe(64);
    await caption(browser, component, "Column gap: after. It is 64 pixels.");
    expect(Math.round((await low()).y)).toBe(Math.round((await tall()).y));
    await flip("Put the low cell at the end");
    const ends = async () =>
      Math.round((await low()).y + (await low()).height - (await tall()).y - (await tall()).height);
    await expect.poll(ends).toBe(0);
    await caption(browser, component, "Align: the low cell stands at the bottom of its row.");

    const wide = async (name: string) => Math.round((await place(name)).width);
    expect(await wide(gridDetailsNames.whole)).toBe(560);
    expect(await wide(gridDetailsNames.six)).toBe(276);
    await caption(
      browser,
      component,
      "Columns: before. The grid counts 12, and a column with no span takes the whole row.",
    );
    await flip("Count 24 columns");
    await expect.poll(() => wide(gridDetailsNames.six)).toBe(134);
    expect(await wide(gridDetailsNames.whole)).toBe(560);
    await caption(
      browser,
      component,
      "Columns: after. The grid counts 24. The column of 6 is narrower, and the one with no span still takes the whole row.",
    );

    expect(
      await styleOf(
        section.getByRole("group", { name: gridDetailsNames.boxes, exact: true }),
        "display",
      ),
    ).toBe("grid");
    const width = async () => Math.round((await place("First box")).width);
    expect(await width()).toBe(140);
    await caption(browser, component, "Auto-fill: two boxes, and room for two more.");
    await flip("Let the boxes fill the row");
    await expect.poll(width).toBe(280);
    await caption(browser, component, "Auto-fit: the two boxes share the whole row.");
    expect((await place("First box")).height).toBeLessThan(80);
    await flip("Make every row 80 pixels high");
    await expect.poll(async () => Math.round((await place("First box")).height)).toBe(80);
    await caption(browser, component, "Rows: each is 80 pixels high.");
  });
});
