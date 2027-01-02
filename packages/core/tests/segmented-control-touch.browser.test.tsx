import { beforeAll, expect, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import { library } from "#/tests/font-family.ts";
import { mounted, pageOf } from "#/tests/touch-page.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { SegmentedControl } = library;

beforeAll(linkLibraryStylesheets);

test("on a touch screen, a SegmentedControl in a row takes a press over its whole height, 40 pixels, and one in a column only where its segments are", async () => {
  const shown = (orientation: "horizontal" | "vertical") =>
    pageOf(
      mounted(() => (
        <SegmentedControl aria-label="View" data={["Day", "Week"]} orientation={orientation} />
      )).innerHTML,
    );
  const row = await commands.targetsOnATouchScreen(shown("horizontal"), "input");
  const column = await commands.targetsOnATouchScreen(shown("vertical"), "input");

  expect(row.map(({ height }) => height)).toEqual([40, 40]);
  expect(column.map(({ height }) => height)).toEqual([32, 32]);
});
