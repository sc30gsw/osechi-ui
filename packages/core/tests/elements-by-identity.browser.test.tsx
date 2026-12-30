import { expect, test } from "vite-plus/test";

test("toEqual tells an element from another one that looks the same", () => {
  const element = document.createElement("input");
  const alike = element.cloneNode();
  expect(element.isEqualNode(alike)).toBe(true);
  expect([element]).toEqual([element]);
  expect([element]).not.toEqual([alike]);
  expect({ element }).not.toStrictEqual({ element: alike });
});
