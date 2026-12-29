import { expect, test } from "vite-plus/test";
import { digitsToShow, editedNumber, type NumberRules, textOf } from "#/src/number-text.ts";

const plain: NumberRules = {
  allowLeadingZeros: true,
  allowNegative: true,
  allowedDecimalSeparators: [".", ","],
  decimalScale: undefined,
  decimalSeparator: ".",
  fixedDecimalScale: false,
  isBigInt: false,
  prefix: "",
  suffix: "",
  thousandSeparator: "",
  thousandsGroupStyle: "thousand",
};
const grouped = { ...plain, thousandSeparator: "," };
const money = { ...grouped, prefix: "$", suffix: " each" };
const european = { ...plain, decimalSeparator: ",", thousandSeparator: "." };
const cents = { ...plain, decimalScale: 2, fixedDecimalScale: true };

const marked = (text: string) => {
  const [before = "", selected = "", after] = text.split("|");
  return after === undefined
    ? { before, selected: "", after: selected }
    : { before, selected, after };
};

const withCaret = (text: string, caret: number) => `${text.slice(0, caret)}|${text.slice(caret)}`;

type Act = "Backspace" | "Delete" | { readonly insert: string };

function after(field: string, act: Act, rules: NumberRules): string {
  const { before, selected, after: tail } = marked(field);
  const digits = digitsToShow(before + selected + tail, rules, false);
  expect(textOf(digits, rules), "the field shows its own text").toBe(before + selected + tail);
  const erasesAhead = act === "Delete";
  const insert = typeof act === "object" ? act.insert : "";
  const collapsed = typeof act === "string" && selected === "";
  const head = act === "Backspace" && collapsed ? before.slice(0, -1) : before;
  const rest = act === "Delete" && collapsed ? tail.slice(1) : tail;
  const next = editedNumber(
    digits,
    { text: head + insert + rest, caret: (head + insert).length, erasesAhead },
    rules,
  );
  return withCaret(textOf(next.digits, rules), next.caret);
}

const type = (insert: string): Act => ({ insert });

test.each<[string, string, Act, NumberRules, string]>([
  ["a digit", "|", type("5"), plain, "5|"],
  ["a letter", "12|", type("a"), plain, "12|"],
  ["a minus in front", "|12", type("-"), plain, "-|12"],
  ["a minus in the middle", "12|3", type("-"), plain, "-12|3"],
  ["a second minus", "-12|3", type("-"), plain, "12|3"],
  ["a minus that is not allowed", "|12", type("-"), { ...plain, allowNegative: false }, "|12"],
  ["a comma as the point", "12|", type(","), plain, "12.|"],
  ["a point as the comma", "12|", type("."), european, "12,|"],
  ["a point with no decimals", "1|23", type("."), { ...plain, decimalScale: 0 }, "1|23"],
  ["a point before the point", "12|.5", type("."), plain, "12.|5"],
  ["a point after the point", "1.2|3", type("."), plain, "1.2|3"],
  ["a decimal past the scale", "1.23|", type("4"), { ...plain, decimalScale: 2 }, "1.23|"],
  ["a decimal among full ones", "1.|23", type("4"), { ...plain, decimalScale: 2 }, "1.4|2"],
  ["the digit that makes a group", "123|", type("4"), grouped, "1,234|"],
  ["a digit before a group", "|234", type("1"), grouped, "1|,234"],
  ["the first digit with an affix", "|", type("5"), money, "$5| each"],
  ["a digit after the suffix", "$5 each|", type("1"), money, "$51| each"],
  ["a digit before the prefix", "|$5 each", type("1"), money, "$1|5 each"],
  ["a digit with fixed decimals", "|", type("1"), cents, "1|.00"],
  ["a decimal alone", "|", type("."), plain, ".|"],
  ["a digit after a lone point", ".|", type("5"), plain, "0.5|"],
  ["a full-width digit", "1|", type("２"), plain, "12|"],
  ["the point of a Japanese keyboard", "1|", type("。"), plain, "1.|"],
  ["the minus of a Japanese keyboard", "|", type("ー"), plain, "-|"],
  ["a pasted number with groups", "|", type("1,234.56"), plain, "1234.56|"],
  ["a pasted European number", "|", type("1.234,56"), plain, "1234.56|"],
  ["a pasted number with one comma", "|", type("12,5"), plain, "12.5|"],
  ["a pasted group", "|", type("1,234"), grouped, "1,234|"],
  ["a pasted comma that is no group", "|", type("1,23"), grouped, "1.23|"],
  ["a pasted number with many groups", "|", type("1,234,567"), plain, "1234567|"],
  ["a pasted number with its affixes", "|", type("$1,234 each"), money, "$1,234| each"],
  ["a paste over all", "|$12 each|", type("34"), money, "$34| each"],
  ["a paste over a part", "1|2|3", type("99"), plain, "199|3"],
  ["a true minus sign", "|", type("\u22125"), plain, "-5|"],
])("typing %s", (_, field, act, rules, expected) => {
  expect(after(field, act, rules)).toBe(expected);
});

test.each<[string, string, Act, NumberRules, string]>([
  ["the last digit", "1,234|", "Backspace", grouped, "123|"],
  ["a separator", "1,|234", "Backspace", grouped, "|234"],
  ["a separator ahead", "1|,234", "Delete", grouped, "1|34"],
  ["the only digit", "$5| each", "Backspace", money, "|"],
  ["the prefix", "$|5 each", "Backspace", money, "$|5 each"],
  ["the suffix ahead", "$5| each", "Delete", money, "$5| each"],
  ["the sign", "-|$5 each", "Backspace", money, "$|5 each"],
  ["a fixed point", "1.|50", "Backspace", cents, "1|.50"],
  ["a fixed point ahead", "1|.50", "Delete", cents, "1|.50"],
  ["a fixed decimal", "1.5|0", "Backspace", cents, "1.|00"],
  ["the whole part before zeros", "1|.00", "Backspace", cents, "|"],
  ["the whole part before decimals", "1|.50", "Backspace", cents, "|.50"],
  ["a selection", "1|,23|4", "Backspace", grouped, "1|4"],
])("erasing %s", (_, field, act, rules, expected) => {
  expect(after(field, act, rules)).toBe(expected);
});

test("a text that did not change keeps the number, wherever the caret is", () => {
  for (const caret of [0, 1, 2, 5, 6]) {
    expect(
      editedNumber("1234", { text: "$1,234 each", caret, erasesAhead: false }, money).digits,
      `caret at ${caret}`,
    ).toBe("1234");
  }
});
