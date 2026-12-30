import type { JSX } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { classNamesIn } from "#/src/class-names.ts";

test.for<[JSX.ClassValue, string[]]>([
  ["a b", ["a", "b"]],
  [" a\t\tb\nc\fd\re ", ["a", "b", "c", "d", "e"]],
  ["a\u00a0b", ["a\u00a0b"]],
  [5, ["5"]],
  [
    ["a", ["b c", { d: true }]],
    ["a", "b", "c", "d"],
  ],
  [{ "a b": true, c: false, d: undefined, e: true }, ["a", "b", "e"]],
  ["", []],
  [true, []],
  [false, []],
  [null, []],
  [undefined, []],
])("the class %j is the names %j", ([given, names]) => {
  expect(classNamesIn(given)).toEqual(names);
});
