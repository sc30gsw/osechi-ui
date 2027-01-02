import { createEffect, createMemo, createSignal, type Accessor, untrack } from "solid-js";
import {
  type ColorFormat,
  convertHsvaTo,
  hasOpacity,
  type HsvaColor,
  parseColor,
  readColor,
  statedHue,
} from "#/src/color-values.ts";
import { createShownValue } from "#/src/shown-value.ts";

type Change = {
  readonly color: HsvaColor;
  readonly text: string;
};

type Shown = {
  readonly value: string;
  readonly color: HsvaColor;
  readonly taken: Change | undefined;
};

type PickedColorOptions = {
  readonly value: Accessor<string | undefined>;
  readonly defaultValue: Accessor<string | undefined>;
  readonly format: Accessor<ColorFormat>;
  readonly onChange: (value: string) => void;
};

export type PickedColor = {
  readonly value: Accessor<string>;
  readonly color: Accessor<HsvaColor>;
  readonly setValue: (value: string) => void;
  readonly textOf: (change: Partial<HsvaColor>) => string;
  readonly change: (change: Partial<HsvaColor>) => void;
};

export function isSameColor(one: HsvaColor, other: HsvaColor): boolean {
  return convertHsvaTo("hexa", one) === convertHsvaTo("hexa", other);
}

function isOfTheHue(value: string, { h }: HsvaColor): boolean {
  const hue = statedHue(value);
  return hue === undefined || Math.round(hue) % 360 === Math.round(h) % 360;
}

function isOfTheColor(value: string, color: HsvaColor): boolean {
  const read = readColor(value);
  return read !== undefined && isSameColor(read, color);
}

function isTaken({ color, text }: Change, value: string): boolean {
  if (value === text) return true;
  const toldTheHue = statedHue(text) !== undefined;
  return isOfTheColor(value, color) && (!toldTheHue || isOfTheHue(value, color));
}

function shownAfter(shown: Shown, value: string, change: Change | undefined): Shown {
  const { color, taken } = shown;
  if (change !== undefined && change !== taken && isTaken(change, value)) {
    return { value, color: change.color, taken: change };
  }
  const isStill = value === shown.value || (isOfTheColor(value, color) && isOfTheHue(value, color));
  return { value, color: isStill ? color : (readColor(value) ?? color), taken };
}

function firstShown(value: string): Shown {
  return { value, color: readColor(value) ?? parseColor("#FFFFFF"), taken: undefined };
}

export function createPickedColor(options: PickedColorOptions): PickedColor {
  const [value, setValue] = createShownValue<string>({ ...options, finalValue: "#FFFFFF" });
  const [asked, setAsked] = createSignal<Change>();
  const shown = createMemo<Shown>((last) =>
    shownAfter(last ?? firstShown(value()), value(), asked()),
  );
  const color = () => shown().color;
  const textOf = (change: Partial<HsvaColor>) =>
    convertHsvaTo(options.format(), { ...color(), ...change });
  const change = (given: Partial<HsvaColor>) => {
    const text = textOf(given);
    const opacity = hasOpacity(options.format()) ? {} : { a: 1 };
    setAsked({ color: { ...color(), ...given, ...opacity }, text });
    setValue(text);
  };
  createEffect(options.format, () => untrack(() => change({})), { defer: true });
  return { value, color, setValue, textOf, change };
}
