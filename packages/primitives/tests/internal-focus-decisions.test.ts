import { expect, test } from "vite-plus/test";
import { firstTaking, returnsFocus } from "#/src/internal-focus-decisions.ts";

test("firstTaking tries the candidates in order and none after the first that takes", () => {
  const tried: string[] = [];
  const taken = firstTaking(["a", "b", "c", "d"], (candidate) => {
    tried.push(candidate);
    return candidate === "b" || candidate === "c";
  });

  expect([taken, tried]).toEqual(["b", ["a", "b"]]);
  expect(firstTaking([], () => true)).toBeUndefined();
});

test("returnsFocus reads shouldReturnFocus only when focus is where a close returns it from", () => {
  const read: string[] = [];
  const shouldReturn = (at: string) => () => {
    read.push(at);
    return true;
  };

  expect(returnsFocus("elsewhere", shouldReturn("elsewhere"))).toBe(false);
  expect(returnsFocus("body", shouldReturn("body"))).toBe(true);
  expect(read).toEqual(["body"]);
});
