import { expect, test } from "vite-plus/test";
import {
  cellsOf,
  charsIn,
  charsRead,
  isFilled,
  layoutFor,
  layoutReading,
  maskedValue,
  movedBehind,
  patternOf,
  readInserted,
  textFrom,
  withSlotsHidden,
  withSlotsShown,
} from "#/src/internal-mask.ts";

test("a layout reads escapes, optional slots and tokens, and what modify changes wins over the options", () => {
  const { slots, slotChar } = layoutFor(
    {
      mask: "99",
      tokens: { h: /[a-f]/ },
      slotChar: "#",
      modify: (raw) => (raw === "x" ? { mask: "\\9h?9-\\9", slotChar: null } : undefined),
    },
    "x",
  );
  expect([slots, slotChar]).toEqual([
    [
      { kind: "literal", char: "9", optional: false },
      { kind: "token", pattern: /[a-f]/, optional: false },
      { kind: "token", pattern: /[0-9]/, optional: true },
      { kind: "literal", char: "-", optional: true },
      { kind: "literal", char: "9", optional: true },
    ],
    "",
  ]);
});

test("each character goes into the next slot that takes it, past the slots that do not, and one that no slot takes is left out", () => {
  const { slots } = layoutFor({ mask: "+1 (9a9)" }, "");
  const cells = ["x5y", "57", "-"].map((raw) => cellsOf(raw, slots));
  expect(cells).toEqual([
    ["+", "1", " ", "(", "", "x", "5", ")"],
    ["+", "1", " ", "(", "5", "", "7", ")"],
    ["+", "1", " ", "("],
  ]);
  expect(cells.map((entry) => textFrom(charsIn(entry, slots)))).toEqual(["x5", "57", ""]);
});

test("text put in is read as masked text when it brings a literal or more characters than slots are left", () => {
  const layout = layoutFor({ mask: "+1 (99) 9" }, "");
  expect(
    ["+1 (23) 4", "1234", "123", "1_3", "?"].map((text) =>
      readInserted(charsRead(text, {}), layout, 4),
    ),
  ).toMatchObject([
    { placed: "234", unplaced: "" },
    { placed: "234", unplaced: "" },
    { placed: "123", unplaced: "" },
    { placed: "13", unplaced: "" },
    { placed: "", unplaced: "" },
  ]);
  expect(readInserted(charsRead("12345", {}), layout, 4)).toMatchObject({
    placed: "234",
    unplaced: "5",
  });
});

test("a text of 300,000 characters is read before the test's time runs out", () => {
  const { placed } = readInserted(
    charsRead("1".repeat(300_000), {}),
    layoutFor({ mask: "999" }, ""),
    0,
  );
  expect(placed).toBe("111");
});

test("what is behind an insertion moves one slot on or is dropped, and what is behind an erasing moves to the next slot that takes it", () => {
  const { slots } = layoutFor({ mask: "9a9a" }, "");
  const behind = [
    { char: "1", slot: 2 },
    { char: "b", slot: 3 },
  ];
  expect([movedBehind(slots, behind, 3), movedBehind(slots, behind, 0)]).toEqual([
    [{ char: "b", slot: 3 }],
    [
      { char: "1", slot: 0 },
      { char: "b", slot: 1 },
    ],
  ]);
});

test("a value that modify gives another mask keeps what its last mask has slots for", () => {
  const options = {
    mask: "99999",
    modify: (raw: string) => (raw.startsWith("1") ? { mask: "(9)-999", slotChar: "#" } : undefined),
  };
  const { raw, cells, slotChar } = maskedValue("12345", (value) => layoutFor(options, value));
  expect([raw, cells.join(""), slotChar]).toEqual(["1234", "(1)-234", "#"]);
});

test("a layout is read from the masked text it wrote", () => {
  const options = {
    mask: "99-99",
    modify: (raw: string) => (raw.startsWith("3") ? { mask: "999.9" } : undefined),
  };
  expect(layoutReading(options, "341.2")).toEqual(layoutFor(options, "3412"));
});

test("an empty slot shows its character, one that was passed over shows a space without one, and the text ends at the first that shows nothing", () => {
  const { slots } = layoutFor({ mask: "a-9-9" }, "");
  const shown = (raw: string) =>
    ["_", "abcde", "ab", ""].map((slotChar) =>
      withSlotsShown({ cells: cellsOf(raw, slots), slots, slotChar }),
    );
  expect([shown("x"), shown("1")]).toEqual([
    ["x-_-_", "x-c-e", "x-_-_", "x-"],
    ["_-1-_", "a-1-e", "a-1-_", " -1-"],
  ]);
});

test("a value fills a layout when each slot that is not optional has a character", () => {
  const { slots } = layoutFor({ mask: "9-9?-9" }, "");
  expect(["12", "1", "a2"].map((raw) => isFilled(cellsOf(raw, slots), slots))).toEqual([
    true,
    false,
    false,
  ]);
});

test("a pattern keeps an alternation inside its slot and escapes literals", () => {
  const { slots } = layoutFor({ mask: [/a|b/, "."] }, "");
  expect([patternOf(slots, true), patternOf(slots, false)]).toEqual(["(a|b)\\.", "(?:a|b)\\."]);
});

test("a value without its empty slots ends before the optional part while that holds no character", () => {
  const layout = layoutFor({ mask: "9-?-(9)" }, "");
  expect(
    ["1", "12", ""].map((raw) => withSlotsHidden({ ...layout, cells: cellsOf(raw, layout.slots) })),
  ).toEqual(["1-", "1--(2)", ""]);
});
