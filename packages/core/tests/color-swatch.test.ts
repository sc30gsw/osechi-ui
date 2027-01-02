import { expect, test } from "vite-plus/test";
import { render } from "#/tests/fixture-markup.ts";

test("a ColorSwatch paints its colour, and nothing for one that CSS cannot take", () => {
  expect(render("ColorSwatch", { color: "teal" })).toContain("background-color");
  expect(render("ColorSwatch", { color: "teal; top: 0" })).not.toContain("background-color");
});
