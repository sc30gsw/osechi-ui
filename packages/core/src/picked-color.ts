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
  readonly showsInTheText: boolean;
};

type Shown = {
  readonly value: string;
  readonly color: HsvaColor;
  readonly change: Change | undefined;
  readonly isSettled: boolean;
};

type PickedColorOptions = {
  readonly value: Accessor<string | undefined>;
  readonly defaultValue: Accessor<string | undefined>;
  readonly format: Accessor<ColorFormat>;
  readonly onChange: (value: string) => void;
};

type PickedColor = {
  readonly value: Accessor<string>;
  readonly color: Accessor<HsvaColor>;
  readonly setValue: (value: string) => void;
  readonly textOf: (change: Partial<HsvaColor>) => string;
  readonly change: (change: Partial<HsvaColor>) => void;
};

export function isSameColor(one: HsvaColor, other: HsvaColor): boolean {
  return convertHsvaTo("hexa", one) === convertHsvaTo("hexa", other);
}

function writes(value: string, color: HsvaColor): boolean {
  const read = readColor(value);
  const hue = statedHue(value);
  const isOfTheHue = hue === undefined || Math.round(hue) % 360 === Math.round(color.h) % 360;
  return read !== undefined && isSameColor(read, color) && isOfTheHue;
}

function isTaken({ color, text, showsInTheText }: Change, value: string, hasMoved: boolean) {
  return value === text || ((hasMoved || !showsInTheText) && writes(value, color));
}

function shownAfter(shown: Shown, value: string, change: Change | undefined): Shown {
  const hasMoved = value !== shown.value;
  const isPending = change !== undefined && (change !== shown.change || !shown.isSettled);
  if (isPending && isTaken(change, value, hasMoved)) {
    return { value, color: change.color, change, isSettled: true };
  }
  const color = writes(value, shown.color) ? shown.color : (readColor(value) ?? shown.color);
  return { value, color, change, isSettled: hasMoved || !isPending };
}

export function createPickedColor(options: PickedColorOptions): PickedColor {
  const [value, setValue] = createShownValue<string>({ ...options, finalValue: "#FFFFFF" });
  const [asked, setAsked] = createSignal<Change>();
  const shown = createMemo<Shown>((last) =>
    last === undefined
      ? {
          value: value(),
          color: readColor(value()) ?? parseColor("#FFFFFF"),
          change: undefined,
          isSettled: true,
        }
      : shownAfter(last, value(), asked()),
  );
  const color = () => shown().color;
  const textOf = (change: Partial<HsvaColor>) =>
    convertHsvaTo(options.format(), { ...color(), ...change });
  const change = (given: Partial<HsvaColor>) => {
    const text = textOf(given);
    const opacity = hasOpacity(options.format()) ? {} : { a: 1 };
    setAsked({
      color: { ...color(), ...given, ...opacity },
      text,
      showsInTheText: text !== textOf({}),
    });
    setValue(text);
  };
  createEffect(options.format, () => untrack(() => change({})), { defer: true });
  return { value, color, setValue, textOf, change };
}
