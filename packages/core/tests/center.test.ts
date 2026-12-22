import { expect, test } from "vite-plus/test";
import { library } from "#/tests/built-library.ts";

test("Center.classes maps its root part to the root's stable class", () => {
  expect(Reflect.get(library.Center, "classes")).toEqual({ root: "osechi-Center-root" });
});
