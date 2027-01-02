import { beforeAll, expect, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import { library } from "#/tests/font-family.ts";
import { mounted, pageOf } from "#/tests/touch-page.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Rating } = library;

beforeAll(linkLibraryStylesheets);

test("on a touch screen, each star takes a press over 44 pixels of height and 36 of width, ten of them share a narrower page, and stars that only show keep their size", async () => {
  const shown = (props: Parameters<typeof Rating>[0]) =>
    pageOf(mounted(() => <Rating aria-label="Tea" count={10} {...props} />).innerHTML);
  const stars = await commands.targetsOnATouchScreen(shown({}), `input:not([value="0"])`);
  const narrow = await commands.targetsOnATouchScreen(
    `<div style="width: 328px">${shown({})}</div>`,
    `input:not([value="0"])`,
  );
  const read = await commands.targetsOnATouchScreen(
    shown({ readOnly: true, value: 4 }),
    ".osechi-Rating-symbolGroup",
  );

  expect(stars.map(({ width, height }) => [width, height])).toEqual(Array(10).fill([36, 44]));
  expect(stars.every(({ isReached }) => isReached)).toBe(true);
  expect(narrow.reduce((sum, { width }) => sum + width, 0)).toBeCloseTo(328, 0);
  expect(narrow.every(({ isReached }) => isReached)).toBe(true);
  expect(read.map(({ width, height }) => [width, height])).toEqual(Array(10).fill([24, 24]));
});
