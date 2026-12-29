import {
  type Decimal,
  type NumberLayout,
  parsedDecimal,
  readFrom,
  scaled,
  writtenDecimal,
} from "#/src/number-format.ts";

export type NumberRules = NumberLayout & {
  readonly allowedDecimalSeparators: readonly string[];
  readonly allowLeadingZeros: boolean;
  readonly isBigInt: boolean;
};

/** `digits` is the number as it is typed so far, such as `-12.` or `0.50`: plain digits, one leading minus and one point. */
export type NumberValue = number | bigint | string;

export type NumberEdit = {
  readonly text: string;
  readonly caret: number;
  readonly erasesAhead: boolean;
};

export type EditedNumber = { readonly digits: string; readonly caret: number };

const charactersOfASafeNumber = 13;
const nothingButSigns = /^-?\.?$/;

function decimalOf(digits: string): Decimal {
  const negative = digits.startsWith("-");
  const [integer = "", fraction] = digits.slice(negative ? 1 : 0).split(".");
  return { negative, integer, fraction };
}

function digitsOf({ negative, integer, fraction }: Decimal): string {
  return `${negative ? "-" : ""}${integer}${fraction === undefined ? "" : `.${fraction}`}`;
}

export function plainDigits(value: number | bigint): string {
  const decimal = parsedDecimal(String(value));
  return decimal === undefined ? "" : digitsOf(decimal);
}

const allowsMinus = ({ allowNegative, prefix }: NumberRules) =>
  allowNegative && !prefix.startsWith("-");

function settled(decimal: Decimal, rules: NumberRules): string {
  return digitsOf({
    ...scaled(decimal, rules),
    negative: decimal.negative && allowsMinus(rules),
  });
}

export function digitsToShow(
  value: NumberValue | undefined | null,
  rules: NumberRules,
  isPlain = !/\d/.test(rules.prefix + rules.suffix),
): string {
  if (value === undefined || value === null || value === "") return "";
  const text = String(value);
  if (text === "-") return allowsMinus(rules) ? "-" : "";
  if (nothingButSigns.test(text)) return settled(decimalOf(text), rules);
  const plain = typeof value !== "string" || isPlain ? parsedDecimal(text) : undefined;
  const decimal = plain ?? (typeof value === "string" ? readFrom(text, rules) : undefined);
  return decimal === undefined ? "" : settled(decimal, rules);
}

export function textOf(digits: string, rules: NumberRules): string {
  return digits === "" || digits === "-" ? digits : writtenDecimal(decimalOf(digits), rules);
}

export function valueOf(
  digits: string,
  rules: NumberRules,
  mostCharacters = charactersOfASafeNumber,
): NumberValue {
  const { negative, integer, fraction } = decimalOf(digits);
  const significant = integer.replace(/^0+(?=\d)/, "");
  if (rules.allowLeadingZeros && significant !== integer) return digits;
  const plain = digitsOf({ negative, integer: significant || "0", fraction });
  if (rules.isBigInt) return /\d/.test(digits) && fraction === undefined ? BigInt(plain) : digits;
  const isExact = /\d/.test(digits) && plainDigits(Number(plain)) === plain;
  return isExact && digits.replace(".", "").length <= mostCharacters ? Number(plain) : digits;
}

export function caretRange(digits: string, rules: NumberRules): readonly [number, number] {
  const text = textOf(digits, rules);
  if (digits === "" || digits === "-") return [0, text.length];
  const sign = digits.startsWith("-") ? 1 : 0;
  return [sign + rules.prefix.length, text.length - rules.suffix.length];
}

function glyphStarts(digits: string, rules: NumberRules): number[] {
  const text = textOf(digits, rules);
  let from = caretRange(digits, rules)[0];
  return Array.from(digits, (character) => {
    if (character === "-") return 0;
    const glyph = character === "." ? rules.decimalSeparator : character;
    const start = text.indexOf(glyph, from);
    from = start + glyph.length;
    return start;
  });
}

function caretAfter(digits: string, count: number, rules: NumberRules): number {
  const [first, last] = caretRange(digits, rules);
  const character = digits[count - 1];
  if (character === undefined || (character === "-" && digits !== "-")) return first;
  const start = glyphStarts(digits, rules)[count - 1] ?? last;
  return start + (character === "." ? rules.decimalSeparator.length : 1);
}

const isOneOf = (candidates: readonly string[], character: string | undefined) =>
  character !== undefined && candidates.includes(character);

function pointIn(
  text: string,
  { allowedDecimalSeparators, decimalSeparator, ...rules }: NumberRules,
): number {
  const candidates = [...allowedDecimalSeparators, decimalSeparator];
  const last = Array.from(text.matchAll(/\D/g), ({ index }) => index).findLast((index) =>
    isOneOf(candidates, text[index]),
  );
  const separator = last === undefined ? undefined : text[last];
  if (last === undefined || separator === undefined) return -1;
  if (text.indexOf(separator) !== last) return -1;
  if (separator === decimalSeparator || separator !== rules.thousandSeparator) return last;
  const group = rules.thousandsGroupStyle === "wan" ? 4 : 3;
  const digitsAfter = /^\d*/.exec(text.slice(last + 1))?.[0].length;
  return digitsAfter === group ? -1 : last;
}

const plainGlyphs: Readonly<Record<string, string>> = {
  "\u2212": "-",
  "\u30fc": "-",
  "\u3001": ",",
  "\u3002": ".",
};

function digitsTyped(typed: string, rules: NumberRules): string {
  const text = typed
    .normalize("NFKC")
    .replace(/[\u2212\u30fc\u3001\u3002]/g, (glyph) => plainGlyphs[glyph] ?? glyph);
  if (text.length === 1 && rules.decimalScale === 0 && !/[\d-]/.test(text)) return "";
  const point = pointIn(text, rules);
  return Array.from(text, (character, index) => (index === point ? "." : character))
    .filter((character, index) => /[\d-]/.test(character) || index === point)
    .join("");
}

function withoutAffixes(typed: string, { prefix, suffix }: NumberRules): string {
  const start = prefix !== "" && typed.startsWith(prefix) ? prefix.length : 0;
  const end = suffix !== "" && typed.endsWith(suffix) ? typed.length - suffix.length : undefined;
  return typed.slice(start, end);
}

function sharedStart(left: string, right: string): number {
  let length = 0;
  while (length < left.length && left[length] === right[length]) length += 1;
  return length;
}

type Splice = { readonly start: number; readonly end: number; readonly typed: string };

function spliceBetween(shown: string, { text, caret }: NumberEdit): Splice {
  const tail = text.slice(caret);
  const kept = shown.endsWith(tail) ? tail.length : 0;
  const end = shown.length - kept;
  const written = text.slice(0, text.length - kept);
  const start = sharedStart(shown.slice(0, end), written);
  return { start, end, typed: written.slice(start) };
}

const withOnePoint = (digits: string) => {
  const point = digits.indexOf(".");
  const unsigned = digits.replaceAll("-", "");
  if (point === -1) return unsigned;
  const [integer = "", ...rest] = unsigned.split(".");
  return `${integer}.${rest.join("")}`;
};

function joined(before: string, after: string, rules: NumberRules): EditedNumber {
  const all = before + after;
  const minus = all.split("-").length === 2 && allowsMinus(rules) ? "-" : "";
  const { decimalScale = Infinity } = rules;
  const { integer, fraction } = decimalOf(withOnePoint(all));
  const digits =
    integer === "" && fraction === undefined
      ? minus
      : settled(
          { negative: minus !== "", integer, fraction: fraction?.slice(0, decimalScale) },
          rules,
        );
  const count = (digits.startsWith("-") ? 1 : 0) + withOnePoint(before).length;
  return { digits, caret: Math.min(count, digits.length) };
}

function withItsValueShown({ digits, caret }: EditedNumber, rules: NumberRules): EditedNumber {
  const shown = digitsToShow(valueOf(digits, rules), rules, true);
  return { digits: shown, caret: Math.max(0, shown.length - (digits.length - caret)) };
}

export function caretBefore(digits: string, edit: NumberEdit, rules: NumberRules): number {
  const { start, end, typed } = spliceBetween(textOf(digits, rules), edit);
  return typed === "" && !edit.erasesAhead ? end : start;
}

export function floatOf(digits: string): number | undefined {
  return /\d/.test(digits) ? Number(digits) : undefined;
}

export function editedNumber(digits: string, edit: NumberEdit, rules: NumberRules): EditedNumber {
  const shown = textOf(digits, rules);
  const { start, end, typed } = spliceBetween(shown, edit);
  const starts = glyphStarts(digits, rules);
  const countBefore = (position: number) => starts.filter((at) => at < position).length;
  const [first, last] = caretRange(digits, rules);
  const from = countBefore(start);
  const to = countBefore(end);
  const added = digitsTyped(start === 0 ? withoutAffixes(typed, rules) : typed, rules);
  const removed = digits.slice(from, to);
  const at = (next: EditedNumber): EditedNumber => {
    const { digits: settledDigits, caret } = withItsValueShown(next, rules);
    return { digits: settledDigits, caret: caretAfter(settledDigits, caret, rules) };
  };
  if (typed === "") {
    if (removed === "." && rules.fixedDecimalScale && Boolean(rules.decimalScale)) {
      return at({ digits, caret: from });
    }
    if (removed === "" && start < end && start >= first && end <= last) {
      return edit.erasesAhead
        ? at(joined(digits.slice(0, from), digits.slice(from + 1), rules))
        : at(joined(digits.slice(0, Math.max(0, from - 1)), digits.slice(to), rules));
    }
  }
  const before = digits.slice(0, from) + added;
  const after = digits.slice(to);
  const onlyZerosAreLeft = to > from && /^-?$/.test(before) && /^\.0*$/.test(after);
  return at(joined(before, onlyZerosAreLeft ? "" : after, rules));
}
