import { expect, test } from "vite-plus/test";
import { unformatMask } from "#/src/index.ts";

test("unformatMask gives the characters in the slots and none of the literals", () => {
  expect(unformatMask("+1 (555) 12", { mask: "+1 (999) 999-9999" })).toBe("55512");
});
