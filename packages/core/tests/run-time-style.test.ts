import { expect, test } from "vite-plus/test";
import { nonceOf } from "#/src/run-time-style.ts";

test("a nonce is kept as it is given, and an empty or blank one is none", () => {
  expect(nonceOf("abc=")).toBe("abc=");
  expect([undefined, null, "", "  "].map(nonceOf)).toEqual([
    undefined,
    undefined,
    undefined,
    undefined,
  ]);
});
