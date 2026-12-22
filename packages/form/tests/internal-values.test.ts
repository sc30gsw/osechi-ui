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

class Money {
  currency = "JPY";
  readonly #cents: number;
  constructor(cents: number) {
    this.#cents = cents;
  }
  valueOf(): number {
    return this.#cents;
  }
}

class Overridden {
  valueOf = 5;
  toString = 5;
  n: number;
  constructor(n: number) {
    this.n = n;
  }
}

class Size {
  width: number;
  constructor(width: number) {
    this.width = width;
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
  ["a class instance with fields", () => new Size(1), () => new Size(2)],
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

class Moment {
  readonly #time: number;
  cached: string | undefined = undefined;
  constructor(time: number) {
    this.#time = time;
  }
  valueOf(): number {
    return this.#time;
  }
  format(): string {
    return (this.cached ??= new Date(this.#time).toISOString());
  }
}

class Interval extends Moment {
  override valueOf(): never {
    throw new TypeError("an interval has no number");
  }
  override toString(): string {
    return `interval ${this.format()}`;
  }
}

test("isDeepEqual lets valueOf alone decide, so a cached field of a date object changes nothing", () => {
  const read = new Moment(1);
  read.format();

  expect(isDeepEqual(read, new Moment(1))).toBe(true);
  expect(isDeepEqual(read, new Moment(2))).toBe(false);
  const dollars = Object.assign(new Money(1), { currency: "USD" });
  expect(isDeepEqual(new Money(1), dollars)).toBe(true);
  expect(isDeepEqual(new Money(1), new Money(2))).toBe(false);
});

test("isDeepEqual lets toString alone decide where no valueOf answers", () => {
  expect(isDeepEqual(new Point(1), new Point(2))).toBe(true);
  expect(isDeepEqual(new Interval(1), new Interval(1))).toBe(true);
  expect(isDeepEqual(new Interval(1), new Interval(2))).toBe(false);
});

test(
  "isDeepEqual compares an instance whose valueOf or toString throws by its own properties",
  { tags: ["rule:nothing-packages-form-src"] },
  () => {
    const copyOf = (money: Money, currency: string) =>
      Object.assign(Object.create(Object.getPrototypeOf(money)), { currency });
    const yen = new Money(1);

    expect(() => copyOf(yen, "JPY").valueOf()).toThrow(TypeError);
    expect(isDeepEqual(yen, copyOf(yen, "JPY"))).toBe(true);
    expect(isDeepEqual(yen, copyOf(yen, "USD"))).toBe(false);
    expect(isDeepEqual(copyOf(yen, "USD"), yen)).toBe(false);
    expect(isDeepEqual(new Overridden(1), new Overridden(1))).toBe(true);
    expect(isDeepEqual(new Overridden(1), new Overridden(2))).toBe(false);
  },
);

test.for([
  ["invalid Dates", () => new Date(Number.NaN)],
  ["instances whose private value is NaN", () => new Amount(Number.NaN)],
] as const)("isDeepEqual takes two %s as equal", ([_name, make]) => {
  expect(isDeepEqual(make(), make())).toBe(true);
});

test("isDeepEqual compares a plain object by its fields, also one named valueOf or toString", () => {
  const same = () => ({ valueOf: "a", toString: "b" });

  expect(isDeepEqual(same(), same())).toBe(true);
  expect(isDeepEqual(same(), { ...same(), toString: "c" })).toBe(false);
  expect(isDeepEqual(Object.create(null), Object.create(null))).toBe(true);
});

const jpeg = { type: "image/jpeg", lastModified: 1 };

test.for([
  ["Map", () => new Map([["a", { n: 1 }]]), () => new Map([["a", { n: 2 }]])],
  ["Map by its keys", () => new Map([["a", 1]]), () => new Map([["b", 1]])],
  ["Map by its size", () => new Map([["a", 1]]), () => new Map()],
  ["Set", () => new Set(["a", "b"]), () => new Set(["a", "c"])],
  ["Set of objects", () => new Set([{ n: 1 }, { n: 2 }]), () => new Set([{ n: 1 }, { n: 1 }])],
  ["File by its name", () => new File(["a"], "a", jpeg), () => new File(["a"], "b", jpeg)],
  ["File by its size", () => new File(["a"], "a", jpeg), () => new File(["ab"], "a", jpeg)],
  [
    "File by its type",
    () => new File(["a"], "a", jpeg),
    () => new File(["a"], "a", { ...jpeg, type: "image/png" }),
  ],
  [
    "File by its date",
    () => new File(["a"], "a", jpeg),
    () => new File(["a"], "a", { ...jpeg, lastModified: 2 }),
  ],
] as const)(
  "isDeepEqual compares %s, and takes two that hold the same as equal",
  ([_name, first, second]) => {
    expect(isDeepEqual(first(), first())).toBe(true);
    expect(isDeepEqual(first(), second())).toBe(false);
    expect(isDeepEqual(second(), first())).toBe(false);
  },
);

test("isDeepEqual takes a Map or a Set that holds the same in another order as equal", () => {
  const [one, two] = [{ n: 1 }, { n: 2 }];

  expect(isDeepEqual(new Set([one, two]), new Set([{ n: 2 }, { n: 1 }]))).toBe(true);
  expect(
    isDeepEqual(
      new Map<unknown, unknown>([
        ["a", one],
        [two, "b"],
      ]),
      new Map<unknown, unknown>([
        [{ n: 2 }, "b"],
        ["a", { n: 1 }],
      ]),
    ),
  ).toBe(true);
});

class Secret {
  readonly #text: string;
  constructor(text: string) {
    this.#text = text;
  }
  reveal(): string {
    return this.#text;
  }
}

test.for([
  ["Blob", () => new Blob(["a"])],
  ["ArrayBuffer", () => new ArrayBuffer(1)],
  ["an instance with only private state", () => new Secret("a")],
] as const)(
  "isDeepEqual compares %s, whose contents it cannot read, by identity",
  ([_name, make]) => {
    const first = make();

    expect(isDeepEqual({ field: first }, { field: first })).toBe(true);
    expect(isDeepEqual({ field: first }, { field: make() })).toBe(false);
  },
);
