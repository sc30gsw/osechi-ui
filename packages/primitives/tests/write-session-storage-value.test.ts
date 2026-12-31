import { expect, test } from "vite-plus/test";
import { writeSessionStorageValue } from "#/src/index.ts";

test("on the server it does nothing", () => {
  expect(writeSessionStorageValue({ key: "kept", value: "written" })).toBe(undefined);
});
