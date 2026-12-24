import { expect, test } from "vite-plus/test";
import { readLocalStorageValue } from "#/src/index.ts";

test("on the server it gives defaultValue, from an accessor too, and undefined where there is none", () => {
  expect(readLocalStorageValue({ key: "kept", defaultValue: "default" })).toBe("default");
  expect(readLocalStorageValue({ key: "kept", defaultValue: () => 3 })).toBe(3);
  expect(readLocalStorageValue({ key: "kept" })).toBe(undefined);
});
