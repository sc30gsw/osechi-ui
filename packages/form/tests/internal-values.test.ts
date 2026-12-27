import { isDeepStrictEqual } from "node:util";
import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { isDeepEqual } from "#/src/internal-values.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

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

test.for([
  ["Map", () => new Map([["a", { n: 1 }]]), () => new Map([["a", { n: 2 }]])],
  ["Map by its keys", () => new Map([["a", 1]]), () => new Map([["b", 1]])],
  ["Map by its size", () => new Map([["a", 1]]), () => new Map()],
  ["Set", () => new Set(["a", "b"]), () => new Set(["a", "c"])],
  ["Set of objects", () => new Set([{ n: 1 }, { n: 2 }]), () => new Set([{ n: 1 }, { n: 1 }])],
] as const)(
  "isDeepEqual compares %s, and takes two that hold the same as equal",
  ([_name, first, second]) => {
    expect(isDeepEqual(first(), first())).toBe(true);
    expect(isDeepEqual(first(), second())).toBe(false);
    expect(isDeepEqual(second(), first())).toBe(false);
  },
);

test("isDeepEqual takes a File as equal to itself alone, also inside a list", () => {
  const make = () => new File(["a"], "a", { type: "image/jpeg", lastModified: 1 });
  const file = make();

  expect(isDeepEqual(file, file)).toBe(true);
  expect(isDeepEqual([file], [file])).toBe(true);
  expect(isDeepEqual(file, make())).toBe(false);
  expect(isDeepEqual([file], [make()])).toBe(false);
});

test.for([
  ["File", () => new File(["a"], "a.txt", { lastModified: 1 })],
  ["Blob", () => new Blob(["a"])],
] as const)(
  "isDeepEqual takes a %s with a path of its own, as a dropped one has, as equal to itself alone",
  ([_name, make]) => {
    const dropped = () => Object.assign(make(), { path: "./a.txt", relativePath: "./a.txt" });
    const first = dropped();

    expect(isDeepEqual(first, first)).toBe(true);
    expect(isDeepEqual(first, dropped())).toBe(false);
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

class Empty {}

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
  ["an instance with no state", () => new Empty()],
] as const)(
  "isDeepEqual compares %s, whose contents it cannot read, by identity",
  ([_name, make]) => {
    const first = make();

    expect(isDeepEqual({ field: first }, { field: first })).toBe(true);
    expect(isDeepEqual({ field: first }, { field: make() })).toBe(false);
  },
);

test("isDeepEqual leaves out the fields a subclass of Map adds", () => {
  class Named extends Map<string, number> {
    label: string;
    constructor(label: string) {
      super([["a", 1]]);
      this.label = label;
    }
  }

  expect(isDeepEqual(new Named("one"), new Named("two"))).toBe(true);
});

type Back = (holder: object) => unknown;

const holders: readonly (readonly [string, (back: Back) => object])[] = [
  [
    "a Map under a key",
    (back) => {
      const map = new Map<string, unknown>();
      return map.set("self", back(map));
    },
  ],
  [
    "a Map as its key",
    (back) => {
      const map = new Map<unknown, string>();
      return map.set(back(map), "self");
    },
  ],
  [
    "a Set",
    (back) => {
      const set = new Set<unknown>();
      return set.add(back(set));
    },
  ],
];

test.for(holders)(
  "isDeepEqual compares %s whose contents point back to it",
  ([_name, holderOf]) => {
    const holder = (n: number) => holderOf((self) => ({ n, self }));

    expect(isDeepEqual(holder(1), holder(1))).toBe(true);
    expect(isDeepEqual(holder(1), holder(2))).toBe(false);
    expect(isDeepEqual({ field: [holder(1)] }, { field: [holder(2)] })).toBe(false);
    expect(
      isDeepEqual(
        holderOf((self) => self),
        holderOf((self) => self),
      ),
    ).toBe(true);
  },
);

test("isDeepEqual forgets what it took for granted in a match that failed", () => {
  const ring = (n: number) => {
    const node = { next: new Map<string, unknown>(), n };
    node.next.set("back", node);
    return node;
  };
  const pair = (first: number, second: number) => new Set([ring(first), ring(second)]);

  expect(isDeepEqual(pair(1, 2), pair(2, 1))).toBe(true);
  expect(isDeepEqual(pair(1, 2), pair(2, 3))).toBe(false);
});

test("isDeepEqual compares Maps that all point to each other in a few steps", () => {
  const reads = { count: 0 };
  const network = (last: number) => {
    const nodes = Array.from({ length: 12 }, (_, id) => ({
      get id() {
        reads.count += 1;
        return id === 11 ? last : id;
      },
      links: new Map<number, unknown>(),
    }));
    for (const node of nodes) {
      for (const [at, other] of nodes.entries()) node.links.set(at, other);
    }
    return nodes;
  };

  expect(isDeepEqual(network(11), network(11))).toBe(true);
  expect(isDeepEqual(network(11), network(12))).toBe(false);
  expect(reads.count).toBeLessThan(1000);
});

test("isDeepEqual matches the objects of a Set in another order without trying every pair", () => {
  const reads = { count: 0 };
  const size = 400;
  const rows = Array.from({ length: size }, (_, n) => n);
  const setOf = (order: readonly number[]) =>
    new Set(
      order.map((n) => ({
        get n() {
          reads.count += 1;
          return n;
        },
      })),
    );

  expect(isDeepEqual(setOf(rows), setOf(rows.toReversed()))).toBe(true);
  expect(reads.count).toBeLessThan(size * 10);
});

test("isDeepEqual matches the same instances in another order without comparing every pair", () => {
  const reads = { count: 0 };
  class Counted {
    readonly #n: number;
    constructor(n: number) {
      this.#n = n;
    }
    valueOf(): number {
      reads.count += 1;
      return this.#n;
    }
  }
  const size = 400;
  const members = Array.from({ length: size }, (_, n) => new Counted(n));

  expect(isDeepEqual(new Set(members), new Set(members.toReversed()))).toBe(true);
  expect(reads.count).toBeLessThan(size * 10);
});

class Width {
  size: unknown;
  constructor(size: unknown) {
    this.size = size;
  }
}

class Height extends Width {}

const leaf = fc.constantFrom<unknown>(0, 1, undefined);

const listWithGaps = (item: fc.Arbitrary<unknown>) =>
  fc
    .tuple(fc.nat({ max: 2 }), fc.array(fc.tuple(fc.nat({ max: 1 }), item), { maxLength: 2 }))
    .map(([length, items]) => {
      const list: unknown[] = [];
      list.length = length;
      for (const [at, value] of items) list[at] = value;
      return list;
    });

const { fieldValue } = fc.letrec<{ fieldValue: unknown }>((tie) => {
  const inside = tie("fieldValue");
  return {
    fieldValue: fc.oneof(
      { maxDepth: 2, depthSize: "small", withCrossShrink: true },
      leaf,
      fc
        .uniqueArray(fc.tuple(fc.constantFrom("a", "b"), inside), {
          maxLength: 2,
          selector: ([key]) => key,
        })
        .map((entries) => Object.fromEntries(entries)),
      listWithGaps(inside),
      fc.array(inside, { maxLength: 2 }).map((members) => new Set(members)),
      fc.tuple(fc.constantFrom(Width, Height), inside).map(([Kind, size]) => new Kind(size)),
    ),
  };
});

test("isDeepEqual agrees with Node's strict comparison on generated records, lists with gaps, sets and class instances", async (context) => {
  const gapAtTheEnd = [1];
  gapAtTheEnd.length = 2;

  await assertProperty(
    context,
    fc.property(fieldValue, fieldValue, (left, right) => {
      const equal = isDeepStrictEqual(left, right);
      expect([isDeepEqual(left, right), isDeepEqual(right, left)]).toStrictEqual([equal, equal]);
    }),
    {
      numRuns: 1000,
      examples: [
        [{ a: 1 }, { a: 1, b: 1 }],
        [new Set([{ a: 1, b: 0 }]), new Set([{ b: 0, a: 1 }])],
        [new Width(1), new Height(1)],
        [[1], gapAtTheEnd],
      ],
    },
  );
});

class Tagged {
  id: number;
  readonly #tag: number;
  constructor(id: number, tag: number) {
    this.id = id;
    this.#tag = tag;
  }
  valueOf(): number {
    return this.#tag;
  }
}

test.for([
  ["NaN and a number", Number.NaN, 1],
  ["a number and NaN", 1, Number.NaN],
  ["a record and null", {}, null],
  ["null and a record", null, {}],
  ["a list and a primitive", [], ""],
  ["an instance and a plain object with the same fields", new Size(1), { width: 1 }],
  ["an empty list and one with a gap", [], Array.from({ length: 1 })],
  ["records that differ only in a key of the right one", { a: undefined }, { b: undefined }],
  ["sets whose members differ in one key", new Set([{ a: 1 }]), new Set([{ a: 1, b: 1 }])],
] as const)("isDeepEqual tells %s apart", ([_name, left, right]) => {
  expect(isDeepEqual(left, right)).toBe(false);
  expect(isDeepEqual(right, left)).toBe(false);
});

test("isDeepEqual compares a field named length by what it holds", () => {
  expect(isDeepEqual({ length: { cm: 1 } }, { length: { cm: 1 } })).toBe(true);
});

test.for([
  [
    "objects with their keys in another order",
    () => new Set([{ a: 1, b: 2 }]),
    () => new Set([{ b: 2, a: 1 }]),
  ],
  [
    "objects with no prototype",
    () => new Set([Object.assign(Object.create(null), { a: 1 })]),
    () => new Set([Object.assign(Object.create(null), { a: 1 })]),
  ],
  [
    "instances that valueOf alone decides, whatever their own fields hold",
    () => new Set([new Tagged(1, 5), new Tagged(2, 6)]),
    () => new Set([new Tagged(3, 6), new Tagged(4, 5)]),
  ],
  ["a record that holds null", () => new Set([{ a: null }]), () => new Set([{ a: null }])],
] as const)("isDeepEqual finds the match of a Set's %s", ([_name, left, right]) => {
  expect(isDeepEqual(left(), right())).toBe(true);
});

test("isDeepEqual tells apart sets of records that point to each other and differ only in a nested value", () => {
  const ring = (n: number) => {
    const back: { back?: object } = {};
    const node = { k: back, n: { v: n } };
    back.back = node;
    return { back, node };
  };
  const [one, two] = [ring(1), ring(2)];
  const copyOf = ({ node }: typeof one) => ({ k: node.k, n: { v: node.n.v } });

  expect(
    isDeepEqual(
      new Set([one.node, copyOf(two), one.back]),
      new Set([two.node, copyOf(one), two.back]),
    ),
  ).toBe(false);
});
