import { expect, test } from "vite-plus/test";
import { readSessionStorageValue } from "#/src/index.ts";

test("on the server it gives defaultValue, from an accessor too, and undefined where there is none", () => {
  expect(readSessionStorageValue({ key: "kept", defaultValue: "default" })).toBe("default");
  expect(readSessionStorageValue({ key: "kept", defaultValue: () => 3 })).toBe(3);
  expect(readSessionStorageValue({ key: "kept" })).toBe(undefined);
});
