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

function isTheTextOf(last: Written, value: string, read: HsvaColor | undefined): boolean {
  if (last.text === value) return true;
  const written = readColor(last.text);
  return written !== undefined && read !== undefined && isSameColor(written, read);
}

export function createPickedColor(options: PickedColorOptions): PickedColor {
  const [value, setValue] = createShownValue<string>({ ...options, finalValue: "#FFFFFF" });
  const [written, setWritten] = createSignal<Written>();
  const color = createMemo<HsvaColor>((shown) => {
    const last = written();
    const given = readColor(value());
    if (last !== undefined && isTheTextOf(last, value(), given)) return last.color;
    const read = given ?? shown ?? parseColor("#FFFFFF");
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
      const opacity = options.format().endsWith("a") ? {} : { a: 1 };
      setWritten({ color: { ...color(), ...change, ...opacity }, text });
      setValue(text);
    },
  };
}
