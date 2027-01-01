import { expect, test } from "vite-plus/test";
import { isCovered, stackAfter, topOf } from "#/src/modal-stack.ts";

test("closing all leaves no Modal in a stack, and an empty stack as it is", () => {
  const empty: readonly string[] = [];
  expect(stackAfter(["a", "b"], { closesAll: true })).toEqual([]);
  expect(stackAfter(empty, { closesAll: true })).toBe(empty);
});

test("a Modal that opens goes on top once, and one that closes leaves the others in order", () => {
  const two = stackAfter(stackAfter([], { opens: "a" }), { opens: "b" });
  expect(two).toEqual(["a", "b"]);
  expect(stackAfter(two, { opens: "a" })).toBe(two);
  expect(stackAfter(two, { closes: "a" })).toEqual(["b"]);
  expect(stackAfter(two, { closes: "c" })).toBe(two);
  expect(topOf(two)).toBe("b");
  expect(["a", "b", "c"].filter((id) => isCovered(two, id))).toEqual(["a"]);
});
