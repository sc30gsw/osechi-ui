import { createEffect, createMemo, createSignal, type Accessor, untrack } from "solid-js";
import {
  type ColorFormat,
  convertHsvaTo,
  type HsvaColor,
  parseColor,
  readColor,
} from "#/src/color-values.ts";
import { createShownValue } from "#/src/shown-value.ts";

type Written = { readonly color: HsvaColor; readonly text: string };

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

export function createPickedColor(options: PickedColorOptions): PickedColor {
  const [value, setValue] = createShownValue<string>({ ...options, finalValue: "#FFFFFF" });
  const [written, setWritten] = createSignal<Written>();
  const color = createMemo<HsvaColor>((shown) => {
    const last = written();
    if (last !== undefined && last.text === value()) return last.color;
    const read = readColor(value()) ?? shown ?? parseColor("#FFFFFF");
    return shown !== undefined && isSameColor(shown, read) ? shown : read;
  });
  const textOf = (change: Partial<HsvaColor>) =>
    convertHsvaTo(options.format(), { ...color(), ...change });
  createEffect(
    options.format,
    () => {
      untrack(() => setValue(textOf({})));
    },
    { defer: true },
  );
  return {
    value,
    color,
    setValue,
    textOf,
    change: (change) => {
      const text = textOf(change);
      setWritten({ color: { ...color(), ...change }, text });
      setValue(text);
    },
  };
}
