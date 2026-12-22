import { expect, test } from "vite-plus/test";
import { isDeepEqual } from "#/src/internal-values.ts";

class Amount {
  readonly #cents: number;
  constructor(cents: number) {
    this.#cents = cents;
  }
  valueOf(): number {
    return this.#cents;
  }
}

class Name {
  readonly #text: string;
  constructor(text: string) {
    this.#text = text;
  }
  toString(): string {
    return this.#text;
  }
}

class Cached {
  cache: string | undefined;
  readonly time: number;
  constructor(time: number, cache?: string) {
    this.time = time;
    this.cache = cache;
  }
  valueOf(): number {
    return this.time;
  }
}

class Point {
  x: number;
  constructor(x: number) {
    this.x = x;
  }
  toString(): string {
    return "a point";
  }
}

test.for([
  ["URL", () => new URL("https://a.example/"), () => new URL("https://b.example/")],
  ["URLSearchParams", () => new URLSearchParams("a=1"), () => new URLSearchParams("a=2")],
  ["an instance with valueOf", () => new Amount(1), () => new Amount(2)],
  ["an instance with toString", () => new Name("a"), () => new Name("b")],
  ["Date", () => new Date(1), () => new Date(2)],
  ["RegExp", () => /a/g, () => /a/i],
  ["a class instance with fields", () => new Point(1), () => new Point(2)],
  [
    "Temporal.PlainDate",
    () => Temporal.PlainDate.from("2026-01-01"),
    () => Temporal.PlainDate.from("2026-01-02"),
  ],
  ["Temporal.Duration", () => Temporal.Duration.from("PT1H"), () => Temporal.Duration.from("PT2H")],
] as const)("isDeepEqual tells two values of %s apart", ([_name, first, second]) => {
  expect(isDeepEqual(first(), first())).toBe(true);
  expect(isDeepEqual(first(), second())).toBe(false);
  expect(isDeepEqual({ field: [first()] }, { field: [second()] })).toBe(false);
});

test("isDeepEqual compares an instance by its valueOf before its own fields", () => {
  expect(isDeepEqual(new Cached(1, "read"), new Cached(1))).toBe(true);
  expect(isDeepEqual(new Cached(1), new Cached(2))).toBe(false);
});

test("isDeepEqual compares a plain object by its fields, also one named valueOf or toString", () => {
  const same = () => ({ valueOf: "a", toString: "b" });

  expect(isDeepEqual(same(), same())).toBe(true);
  expect(isDeepEqual(same(), { ...same(), toString: "c" })).toBe(false);
  expect(isDeepEqual(Object.create(null), Object.create(null))).toBe(true);
});
