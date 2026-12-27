import { expect, test } from "vite-plus/test";
import { removeSessionStorageValue } from "#/src/index.ts";

test("on the server it does nothing", () => {
  expect(removeSessionStorageValue({ key: "kept" })).toBe(undefined);
});
