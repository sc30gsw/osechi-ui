import { expect, test } from "vite-plus/test";
import { library } from "#/tests/built-library.ts";

test("UnstyledButton.classes maps its root part to the root's stable class", () => {
  expect(Reflect.get(library.UnstyledButton, "classes")).toEqual({
    root: "osechi-UnstyledButton-root",
  });
});
