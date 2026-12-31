import { describe, expect, test } from "vite-plus/test";
import {
  keyStep,
  pasteStep,
  pinCells,
  type PinRules,
  pinText,
  typedStep,
} from "#/src/pin-input-states.ts";

const digits: PinRules = {
  type: "number",
  manageFocus: true,
  readOnly: false,
  digitKeysOnly: false,
};

const letters: PinRules = { ...digits, type: "alphanumeric" };

const row = (text: string) => text.split("").map((cell) => (cell === "_" ? "" : cell));

const key = (name: string, held: { ctrlKey?: boolean; metaKey?: boolean } = {}) => ({
  key: name,
  ctrlKey: false,
  metaKey: false,
  ...held,
});

test("a code fills the cells in order, a space leaves one free, and the text of the cells keeps each free one but those at the end", () => {
  expect(pinCells(4, " 1 2 ")).toEqual(row("_1_2"));
  expect(pinCells(4, "123\n")).toEqual(row("123_"));
  expect(pinCells(2, "123")).toEqual(row("12"));
  expect(pinCells(2)).toEqual(row("__"));
  expect(pinCells(-1, "1")).toEqual([]);
  expect(pinText(row("_1_2_"))).toBe(" 1 2");
  expect(pinText(row("___"))).toBe("");
});

describe("text typed in one cell", () => {
  test("puts one character there and moves on, and empty text frees the cell and stays", () => {
    expect(typedStep(row("___"), 0, "1", digits, false)).toEqual({ cells: row("1__"), focus: 1 });
    expect(typedStep(row("12_"), 2, "3", digits, false)).toEqual({ cells: row("123") });
    expect(typedStep(row("123"), 1, "", digits, true)).toEqual({ cells: row("1_3") });
  });

  test("of two characters takes the one the cell does not show, on either side", () => {
    expect(typedStep(row("1__"), 0, "12", digits, false)?.cells).toEqual(row("2__"));
    expect(typedStep(row("1__"), 0, "21", digits, false)?.cells).toEqual(row("2__"));
  });

  test("of three characters or more fills the cells from the first, and focuses the one after", () => {
    expect(typedStep(row("9____"), 0, "123", digits, false)).toEqual({
      cells: row("123__"),
      focus: 3,
    });
  });

  test("loses its spaces when it fills the cells", () => {
    const spaced = { ...digits, type: /[0-9]/ };
    expect(typedStep(row("_____"), 0, " 12 34", spaced, false)).toEqual({
      cells: row("1234_"),
      focus: 4,
    });
  });

  test("that is refused empties the cell alone, or changes nothing beside a character it shows", () => {
    expect(typedStep(row("12"), 0, "a", digits, false)).toEqual({ cells: row("_2") });
    expect(typedStep(row("12"), 0, "1a", digits, false)).toEqual({});
    expect(typedStep(row("1234"), 0, "12a", digits, false)).toEqual({});
  });

  test("that is refused while it is composed is no step at all", () => {
    expect(typedStep(row("12"), 0, "a", digits, true)).toBeUndefined();
    expect(typedStep(row("1234"), 0, "12a", digits, true)).toBeUndefined();
  });
});

test.for([
  ["alphanumeric", "aZ9", true],
  ["alphanumeric", "-a9", false],
  ["alphanumeric", "a9-", false],
  ["number", "109", true],
  ["number", "a09", false],
  ["number", "09a", false],
  [/^[ab]+$/, "aba", true],
  [/^[ab]+$/, "abc", false],
] as const)("a code of type %s takes %j: %s", ([type, text, taken]) => {
  expect(pasteStep(row("___"), text, { ...digits, type })).toEqual(
    taken ? { cells: row(text), focus: 2 } : {},
  );
});

test("a type that names no pattern takes nothing", () => {
  const unknown = { ...digits, type: "letters" as PinRules["type"] };
  expect(pasteStep(row("___"), "abc", unknown)).toEqual({});
});

test("a pasted code loses its spaces, and the focus goes to the first free cell or the last one", () => {
  expect(pasteStep(row("9999"), " 1  2\n", digits)).toEqual({ cells: row("12__"), focus: 2 });
  expect(pasteStep(row("____"), "12345", digits)).toEqual({ cells: row("1234"), focus: 3 });
  expect(pasteStep(row("12"), "34", { ...digits, readOnly: true })).toEqual({});
});

describe("a key in a cell", () => {
  test("that moves goes one cell that way, and nowhere at either end", () => {
    const cells = row("___");
    expect(keyStep(cells, 1, key("ArrowLeft"), digits)).toEqual({ focus: 0 });
    expect(keyStep(cells, 1, key("ArrowRight"), digits)).toEqual({ focus: 2 });
    expect(keyStep(cells, 1, key(" "), digits)).toEqual({ focus: 2 });
    expect(keyStep(cells, 0, key("ArrowLeft"), digits)).toEqual({});
    expect(keyStep(cells, 2, key("ArrowRight"), digits)).toEqual({});
    expect(keyStep(cells, 1, key("ArrowRight"), { ...digits, manageFocus: false })).toEqual({});
  });

  test("that erases empties the cell, and Backspace goes back but from the last cell", () => {
    expect(keyStep(row("123"), 1, key("Delete"), digits)).toEqual({ cells: row("1_3") });
    expect(keyStep(row("123"), 1, key("Backspace"), digits)).toEqual({
      cells: row("1_3"),
      focus: 0,
    });
    expect(keyStep(row("123"), 2, key("Backspace"), digits)).toEqual({ cells: row("12_") });
    expect(keyStep(row("1__"), 1, key("Backspace"), digits)).toEqual({ focus: 0 });
  });

  test("erases nothing in a readOnly field, where Backspace only goes back", () => {
    const locked = { ...digits, readOnly: true };
    expect(keyStep(row("123"), 1, key("Delete"), locked)).toEqual({});
    expect(keyStep(row("1_3"), 1, key("Backspace"), locked)).toEqual({ focus: 0 });
  });

  test("with the character the cell shows moves on, unless a modifier makes it a shortcut", () => {
    expect(keyStep(row("a__"), 0, key("a"), letters)).toEqual({ focus: 1 });
    expect(keyStep(row("a__"), 0, key("b"), letters)).toBeUndefined();
    expect(keyStep(row("a__"), 0, key("a", { ctrlKey: true }), letters)).toBeUndefined();
    expect(keyStep(row("a__"), 0, key("a", { metaKey: true }), letters)).toBeUndefined();
  });

  test("that is no digit does nothing in a field with a numeric keypad, unless it is a shortcut or has a name", () => {
    const keypad = { ...digits, digitKeysOnly: true };
    expect(keyStep(row("___"), 0, key("e"), keypad)).toEqual({});
    expect(keyStep(row("___"), 0, key("5"), keypad)).toBeUndefined();
    expect(keyStep(row("___"), 0, key("v", { ctrlKey: true }), keypad)).toBeUndefined();
    expect(keyStep(row("___"), 0, key("v", { metaKey: true }), keypad)).toBeUndefined();
    expect(keyStep(row("___"), 0, key("Tab"), keypad)).toBeUndefined();
    expect(keyStep(row("___"), 0, key("ArrowRight"), keypad)).toEqual({ focus: 1 });
    expect(keyStep(row("___"), 0, key(" "), keypad)).toEqual({ focus: 1 });
  });
});
