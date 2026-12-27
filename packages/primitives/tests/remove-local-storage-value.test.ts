import { expect, test } from "vite-plus/test";
import { removeLocalStorageValue } from "#/src/index.ts";

test("on the server it does nothing", () => {
  expect(removeLocalStorageValue({ key: "kept" })).toBe(undefined);
});
