import { expect, test } from "vite-plus/test";
import { isQueryWidth, widthOf } from "#/src/query-width.ts";

test("a width is a decimal number and its unit, and any other text is none", () => {
  expect(widthOf("2.5rem")).toEqual({ amount: 2.5, unit: "rem" });
  expect(widthOf(".05em")).toEqual({ amount: 0.05, unit: "em" });
  expect(widthOf("0px")).toEqual({ amount: 0, unit: "px" });
  expect(["", "md", "40", "px", "40 em", "-1px", "40vw"].filter(isQueryWidth)).toEqual([]);
});
