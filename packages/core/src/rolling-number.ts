import { type DecimalLayout, decimalOf } from "#/src/number-format.ts";

export type RollingLayout = DecimalLayout & {
  readonly decimalSeparator: string;
  readonly prefix: string;
  readonly suffix: string;
  readonly thousandSeparator: string;
};

export type Change = { readonly from: number; readonly to: number };

export type Roll = { readonly from: number; readonly to: number };

export type RollingSlot = {
  readonly key: string;
  readonly text: string;
  readonly leaves: boolean;
  readonly roll?: Roll;
};

type Written = { readonly negative: boolean; readonly integer: string; readonly fraction: string };

const digitsPerTurn = 10;

const mostDecimals = 20;

export function shownNumber(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

export function nextChange(last: Change | undefined, to: number): Change {
  if (last === undefined) return { from: to, to };
  return last.to === to ? last : { from: last.to, to };
}

function written(value: number, layout: DecimalLayout): Written {
  const isFilled = layout.fixedDecimalScale && layout.decimalScale !== undefined;
  const {
    negative,
    integer,
    fraction = "",
  } = decimalOf(value, {
    decimalScale: layout.decimalScale ?? mostDecimals,
    fixedDecimalScale: isFilled,
  });
  return {
    negative: negative && /[1-9]/.test(integer + fraction),
    integer,
    fraction: isFilled ? fraction : fraction.replace(/0+$/, ""),
  };
}

function rollOf(from: number, digit: number, grows: boolean): Roll {
  const steps = grows
    ? (digit - from + digitsPerTurn) % digitsPerTurn
    : -((from - digit + digitsPerTurn) % digitsPerTurn);
  const start = from + steps < 0 ? from + digitsPerTurn : from;
  return { from: digit - start, to: digit - start - steps };
}

export function rollingSlots(change: Change, layout: RollingLayout): readonly RollingSlot[] {
  const [from, to] = [written(change.from, layout), written(change.to, layout)];
  const grows = Math.abs(change.to) >= Math.abs(change.from);
  const integerPlaces = Math.max(from.integer.length, to.integer.length);
  const fractionPlaces = Math.max(from.fraction.length, to.fraction.length);

  const mark = (key: string, text: string, was: boolean, is: boolean): RollingSlot[] =>
    text !== "" && (was || is) ? [{ key, text, leaves: !is }] : [];
  const digit = (key: string, was: string, is: string): RollingSlot => {
    const now = Number(is);
    const before = was === " " ? now : Number(was);
    return { key, text: String(now), leaves: is === " ", roll: rollOf(before, now, grows) };
  };

  const integerBefore = from.integer.padStart(integerPlaces);
  const fractionBefore = from.fraction.padEnd(fractionPlaces);
  return [
    ...mark("prefix", layout.prefix, true, true),
    ...mark("sign", "-", from.negative, to.negative),
    ...to.integer
      .padStart(integerPlaces)
      .split("")
      .flatMap((is, index) => {
        const place = integerPlaces - 1 - index;
        const endsGroup = place > 0 && place % 3 === 0;
        return [
          digit(`integer-${place}`, integerBefore.charAt(index), is),
          ...mark(
            `separator-${place}`,
            layout.thousandSeparator,
            endsGroup,
            endsGroup && is !== " ",
          ),
        ];
      }),
    ...mark("decimal", layout.decimalSeparator, from.fraction !== "", to.fraction !== ""),
    ...to.fraction
      .padEnd(fractionPlaces)
      .split("")
      .map((is, index) => digit(`fraction-${index}`, fractionBefore.charAt(index), is)),
    ...mark("suffix", layout.suffix, true, true),
  ];
}

export function shownText(slots: readonly RollingSlot[]): string {
  return slots.map(({ leaves, text }) => (leaves ? "" : text)).join("");
}
