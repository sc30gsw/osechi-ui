import { expect, test } from "vite-plus/test";
import { type PinRules, pinCells } from "#/src/pin-input-states.ts";
import { typedEarlyStep } from "#/src/typed-early-step.ts";

const digits: PinRules = {
  type: "number",
  manageFocus: true,
  readOnly: false,
  digitKeysOnly: false,
};

function read(given: string, texts: readonly string[], focused = -1, rules = digits) {
  const cells = pinCells(texts.length, given);
  const early = texts.map((text, index) => ({ text, given: cells[index] }));
  const step = typedEarlyStep(cells, early, focused, rules);
  return { cells: step.cells?.map((cell) => cell || "_").join(""), focus: step.focus };
}

test("text typed in one cell runs on into the cells after it, and what is past the last is left out", () => {
  expect(read("", ["12", "", "", ""], 0), "two").toEqual({ cells: "12__", focus: 2 });
  expect(read("", ["", "", "7", ""], 2), "in the third").toEqual({ cells: "__7_", focus: 3 });
  expect(read("", ["123456", "", "", ""], 0), "too many").toEqual({ cells: "1234", focus: 3 });
  expect(read("", ["12", "3", "", ""], 1), "and in the next").toEqual({ cells: "123_", focus: 3 });
});

test("a character beside the server's replaces it alone, on either side of it", () => {
  expect(read("1234", ["1", "29", "3", "4"], 1), "after").toEqual({ cells: "1934", focus: 2 });
  expect(read("1234", ["91", "2", "3", "4"], 0), "before").toEqual({ cells: "9234", focus: 1 });
  expect(read("1234", ["1", "", "3", "4"], 1), "deleted").toEqual({
    cells: "1_34",
    focus: undefined,
  });
});

test("a refused character is left out alone, and nothing is asked for when no cell changed", () => {
  expect(read("", ["12a3", "", "", ""], 0), "among others").toEqual({ cells: "123_", focus: 3 });
  expect(read("1234", ["1", "2a", "3", "4"], 1), "beside one").toEqual({
    cells: undefined,
    focus: undefined,
  });
  expect(read("", ["1🍣2", "", "", ""], 0), "of two units").toEqual({ cells: "12__", focus: 2 });
  expect(read("", ["a", "", "", ""], 0), "alone").toEqual({ cells: undefined, focus: undefined });
});

test("the focus stays without manageFocus, and where the user went on", () => {
  const still = { ...digits, manageFocus: false };
  expect(read("", ["1", "", "", ""], 0, still).focus, "without manageFocus").toBeUndefined();
  expect(read("", ["1", "", "", ""], 3).focus, "in another cell").toBeUndefined();
  expect(read("", ["1", "", "", ""]).focus, "in another field").toBeUndefined();
});

test("a cell nobody typed in is not typed again after the text of one before it runs past it", () => {
  expect(read("13", ["245", "3", "", "", ""], 0)).toEqual({ cells: "245__", focus: 3 });
});

test("text beside the server's character takes its place, whatever a cell accepts", () => {
  const letters: PinRules = { ...digits, type: "alphanumeric" };
  expect(read("ab", ["ac", "b"], 0, letters)).toEqual({ cells: "cb", focus: 1 });
});
