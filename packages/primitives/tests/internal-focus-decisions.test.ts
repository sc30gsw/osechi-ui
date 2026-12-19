import { expect, test } from "vite-plus/test";
import { firstTaking, newerAfter, returnsFocus } from "#/src/internal-focus-decisions.ts";

test("a trap tells its own activation from another's by the token's identity, and leaves the set it has as it is when nothing changes", () => {
  const own = Symbol("own");
  const other = Symbol("own");
  const none: ReadonlySet<symbol> = new Set();
  const heard = newerAfter(none, own, { activated: other });

  expect(newerAfter(none, own, { activated: own })).toBe(none);
  expect([...heard]).toEqual([other]);
  expect(newerAfter(heard, own, { activated: other })).toBe(heard);
  expect(newerAfter(heard, own, { released: Symbol("own") })).toBe(heard);
  expect(newerAfter(heard, own, { released: other }).size).toBe(0);
});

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
