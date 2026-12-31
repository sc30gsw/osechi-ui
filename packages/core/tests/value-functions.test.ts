import { expect, expectTypeOf, test } from "vite-plus/test";
import { camelToKebabCase } from "#/src/camel-to-kebab-case.ts";
import { closeOnEscape, noop } from "#/src/close-on-escape.ts";
import { getDefaultZIndex } from "#/src/default-z-index.ts";
import { findClosestNumber } from "#/src/find-closest-number.ts";
import { isNumberLike } from "#/src/is-number-like.ts";
import { deepMerge, filterProps, keys } from "#/src/object-functions.ts";

test("keys gives the keys of an object with their type", () => {
  const found = keys({ name: "Ada", age: 4 });
  expect(found).toEqual(["name", "age"]);
  expectTypeOf(found).toEqualTypeOf<("name" | "age")[]>();
});

test("filterProps leaves out what is undefined, and only that", () => {
  const given: { a: number; b: string | undefined; c: null } = { a: 0, b: undefined, c: null };
  const filtered = filterProps(given);
  expect(filtered).toStrictEqual({ a: 0, c: null });
  expectTypeOf(filtered.a).toEqualTypeOf<number>();
  expectTypeOf(filtered.b).toEqualTypeOf<string | undefined>();
});

test("deepMerge merges plain objects at every depth and changes neither", () => {
  const target = { a: 1, b: { c: 2, deep: { e: 1 } } };
  const source = { b: { d: 3, deep: { f: 2 } } };
  const before = structuredClone([target, source]);
  expect(deepMerge(target, source)).toEqual({ a: 1, b: { c: 2, d: 3, deep: { e: 1, f: 2 } } });
  expect([target, source]).toEqual(before);
});

test("deepMerge replaces a list, an instance of a class and a value as a whole", () => {
  const day = new Date(0);
  expect(
    deepMerge(
      { list: [1, 2], day: { year: 1 }, name: { first: "Ada" }, kept: 1 },
      { list: [3], day, name: "Ada", kept: undefined },
    ),
  ).toStrictEqual({ list: [3], day, name: "Ada", kept: undefined });
});

test("deepMerge keeps a symbol of the target and types the keys of both at every depth", () => {
  const mark = Symbol("mark");
  const merged = deepMerge({ [mark]: 1, b: { c: 2 } }, { b: { d: "md" } });
  expect(merged).toStrictEqual({ [mark]: 1, b: { c: 2, d: "md" } });
  expectTypeOf(merged.b.c).toEqualTypeOf<number>();
  expectTypeOf(merged.b.d).toEqualTypeOf<string>();
});

test("deepMerge writes a key named __proto__ as a key", () => {
  const merged = deepMerge({ a: {} }, JSON.parse('{"__proto__": {"admin": true}}') as object);
  expect("admin" in merged).toBe(false);
  expect(Object.keys(merged)).toEqual(["a", "__proto__"]);
});

test("isNumberLike tells a number and a CSS length from the name of a size", () => {
  const lengths = [10, "10", "10px", "-1.5rem", " .5em ", "50%", "calc(100% - 1px)", "var(--a)"];
  expect(lengths.filter((each) => !isNumberLike(each))).toEqual([]);
  expect(["md", "", "10 px", "px", null, undefined, {}].map(isNumberLike)).toEqual([
    false,
    false,
    true,
    false,
    false,
    false,
    false,
  ]);
});

test("camelToKebabCase puts a hyphen before each capital", () => {
  expect(["backgroundColor", "color", "WebkitBoxOrient"].map(camelToKebabCase)).toEqual([
    "background-color",
    "color",
    "-webkit-box-orient",
  ]);
});

test("getDefaultZIndex rises from the app to the highest", () => {
  expect((["app", "modal", "popover", "overlay", "max"] as const).map(getDefaultZIndex)).toEqual([
    100, 200, 300, 400, 9999,
  ]);
});

test("findClosestNumber takes the first of two that are as near, and the value of an empty list", () => {
  expect(findClosestNumber(6, [0, 5, 10])).toBe(5);
  expect(findClosestNumber(5, [10, 0])).toBe(10);
  expect(findClosestNumber(5, [])).toBe(5);
});

const keyNamed = (key: string) => ({ key }) as KeyboardEvent;

test("closeOnEscape calls back at Escape alone, then onTrigger", () => {
  const calls: string[] = [];
  const handler = closeOnEscape((event) => calls.push(event.key), {
    onTrigger: () => calls.push("trigger"),
    onKeyDown: () => calls.push("onKeyDown"),
  });
  handler(keyNamed("Enter"));
  expect(calls).toEqual([]);
  handler(keyNamed("Escape"));
  expect(calls).toEqual(["Escape", "trigger"]);
});

test("closeOnEscape reads an accessor given as active at each key", () => {
  let opened = false;
  const calls: string[] = [];
  const handler = closeOnEscape(() => calls.push("closed"), {
    active: () => opened,
    onKeyDown: () => calls.push("onKeyDown"),
  });
  handler(keyNamed("Escape"));
  opened = true;
  handler(keyNamed("Escape"));
  expect(calls).toEqual(["onKeyDown", "closed"]);
});

test("closeOnEscape hands every key to onKeyDown while it is not active", () => {
  const calls: string[] = [];
  const onKeyDown = (event: KeyboardEvent) => calls.push(event.key);
  const close = () => calls.push("closed");
  closeOnEscape(close, { active: false, onKeyDown })(keyNamed("Escape"));
  closeOnEscape(undefined, { onKeyDown })(keyNamed("Escape"));
  closeOnEscape(close, { active: false })(keyNamed("Escape"));
  expect(calls).toEqual(["Escape", "Escape"]);
  expect(noop()).toBeUndefined();
});
