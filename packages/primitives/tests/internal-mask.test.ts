import { expect, test } from "vite-plus/test";
import {
  carriedCaret,
  isFilled,
  layoutFor,
  layoutReading,
  maskedOf,
  patternOf,
  rawFitting,
  rawReadFrom,
  tokensBefore,
  withSlotsShown,
} from "#/src/internal-mask.ts";

test("a layout reads escapes, optional slots and tokens, and what modify changes wins over the options", () => {
  const { slots, slotChar } = layoutFor(
    {
      mask: "99",
      tokens: { h: /[a-f]/ },
      slotChar: "#",
      modify: (raw) => (raw === "x" ? { mask: "\\9h?9", slotChar: null } : undefined),
    },
    "x",
  );
  expect([slots, slotChar]).toEqual([
    [
      { kind: "literal", char: "9" },
      { kind: "token", pattern: /[a-f]/, optional: false },
      { kind: "token", pattern: /[0-9]/, optional: true },
    ],
    "",
  ]);
});

test("a raw text is written up to the first slot nothing fits, and what fits is the raw value", () => {
  const { slots } = layoutFor({ mask: "+1 (99)" }, "");
  expect([maskedOf("x5y", slots), rawFitting("x5y6z7", slots)]).toEqual(["+1 (5", "56"]);
});

test("a masked text is read with its literals taken as literals, whether or not all are there", () => {
  const { slots } = layoutFor({ mask: "+1 (99) 9" }, "");
  expect(["+1 (23) 4", "+1234", "234"].map((text) => rawReadFrom(text, slots))).toEqual([
    "234",
    "234",
    "234",
  ]);
});

test("a layout is read from the masked text it wrote", () => {
  const options = {
    mask: "99-99",
    modify: (raw: string) => (raw.startsWith("3") ? { mask: "999.9" } : undefined),
  };
  expect(layoutReading(options, "341.2")).toEqual(layoutFor(options, "3412"));
});

test("empty slots show their character, and end the text where they have none", () => {
  const { slots } = layoutFor({ mask: "9-9-9" }, "");
  expect(
    ["_", "abcde", "ab", ""].map((slotChar) => withSlotsShown("1-", { slots, slotChar })),
  ).toEqual(["1-_-_", "1-c-e", "1-_-_", "1-"]);
});

test("a text fills a layout when each slot that is not optional has a character it takes", () => {
  const { slots } = layoutFor({ mask: "9-9?-9" }, "");
  expect(["1-2", "1-", "a-2"].map((text) => isFilled(text, slots))).toEqual([true, false, false]);
  expect(tokensBefore(slots, 3)).toBe(2);
});

test("a pattern keeps an alternation inside its slot and escapes literals", () => {
  const { slots } = layoutFor({ mask: [/a|b/, "."] }, "");
  expect([patternOf(slots, true), patternOf(slots, false)]).toEqual(["(a|b)\\.", "(?:a|b)\\."]);
});

test("a caret in the text of one mask stands after the same characters in the next", () => {
  const slots = (mask: string) => layoutFor({ mask }, "").slots;
  const carets = [0, 1, 3, 4].map((caret) =>
    carriedCaret("123", caret, slots("99-99"), slots("(9) 999")),
  );
  expect(carets).toEqual([1, 4, 5, 6]);
});
