import { expect, test } from "vite-plus/test";
import { writeLocalStorageValue } from "#/src/index.ts";

test("on the server it does nothing", () => {
  expect(writeLocalStorageValue({ key: "kept", value: "written" })).toBe(undefined);
});
