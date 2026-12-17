import type { JSX } from "@solidjs/web";
import { isRecord } from "#/src/box-mod.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";

export type PartRecord<Styles, V> = { readonly [Part in keyof Styles]?: V };

export type ThemeForm<Props, R> = R | ((theme: OsechiTheme, props: Props) => R);

export type CustomProperties = { readonly [Name: `--${string}`]: string | undefined };

export type StyleValue =
  | JSX.CSSProperties
  | string
  | undefined
  | ((theme: OsechiTheme) => StyleValue)
  | readonly StyleValue[];

function applied(given: unknown, ...args: [theme: OsechiTheme, props?: object]): unknown {
  return typeof given === "function" ? given(...args) : given;
}

export function stylesOf(entry: unknown): JSX.CSSProperties {
  const style: JSX.CSSProperties = {};
  if (!isRecord(entry)) return style;
  for (const [property, value] of Object.entries(entry)) {
    if (typeof value === "string" || typeof value === "number") Reflect.set(style, property, value);
  }
  return style;
}

function isCustomProperty(entry: [string, unknown]): entry is [name: `--${string}`, value: string] {
  return entry[0].startsWith("--") && typeof entry[1] === "string";
}

export function partsOf(
  given: unknown,
  theme: OsechiTheme,
  props: object,
): Readonly<Record<string, unknown>> {
  const parts = applied(given, theme, props);
  return isRecord(parts) ? parts : {};
}

function isClassValue(value: unknown): value is JSX.ClassValue {
  if (Array.isArray(value)) return value.every(isClassValue);
  return (
    value === null ||
    ["string", "number", "boolean", "undefined"].includes(typeof value) ||
    (isRecord(value) &&
      Object.values(value).every((on) => ["boolean", "undefined"].includes(typeof on)))
  );
}

export function classesOf(
  given: unknown,
  theme: OsechiTheme,
  props: object,
): Readonly<Record<string, JSX.ClassValue>> {
  return Object.fromEntries(
    Object.entries(partsOf(given, theme, props)).filter(
      (entry): entry is [string, JSX.ClassValue] => isClassValue(entry[1]),
    ),
  );
}

export function varsOf(
  given: unknown,
  theme: OsechiTheme,
  props: object,
): Readonly<Record<string, Readonly<Record<`--${string}`, string>>>> {
  if (typeof given !== "function") return {};
  return Object.fromEntries(
    Object.entries(partsOf(given, theme, props)).map(([part, entry]) => [
      part,
      Object.fromEntries(isRecord(entry) ? Object.entries(entry).filter(isCustomProperty) : []),
    ]),
  );
}

const styleToken =
  /\/\*[\s\S]*?(?:\*\/|$)|"(?:\\[\s\S]|[^"\\])*"?|'(?:\\[\s\S]|[^'\\])*'?|[^"'/;()]+|[\s\S]/g;

function declarationsIn(text: string): string[] {
  const found = [""];
  let depth = 0;
  for (const [written] of text.matchAll(styleToken)) {
    if (written === ";" && depth === 0) found.push("");
    else if (!written.startsWith("/*")) {
      if (written === "(") depth += 1;
      if (written === ")") depth = Math.max(0, depth - 1);
      found[found.length - 1] += written;
    }
  }
  return found;
}

export function parsedStyle(text: string): JSX.CSSProperties {
  return inOrder(
    declarationsIn(text).flatMap((declaration) => {
      const colon = declaration.indexOf(":");
      if (colon === -1) return [];
      const name = declaration.slice(0, colon).trim();
      const value = declaration
        .slice(colon + 1)
        .replace(/!\s*important\s*$/i, "")
        .trim();
      if (name === "" || value === "") return [];
      return [{ [name.startsWith("--") ? name : name.toLowerCase()]: value }];
    }),
  );
}

function piecesOf(given: unknown, theme: OsechiTheme): JSX.CSSProperties[] {
  if (Array.isArray(given)) return given.flatMap((each: unknown) => piecesOf(each, theme));
  if (typeof given === "function") return piecesOf(applied(given, theme), theme);
  if (typeof given === "string") return [parsedStyle(given)];
  return isRecord(given) ? [stylesOf(given)] : [];
}

export function inOrder(objects: readonly JSX.CSSProperties[]): JSX.CSSProperties {
  const merged: JSX.CSSProperties = {};
  for (const [property, value] of objects.flatMap((object) => Object.entries(object))) {
    Reflect.deleteProperty(merged, property);
    Reflect.set(merged, property, value);
  }
  return merged;
}

export function styleOf(given: unknown, theme: OsechiTheme): JSX.CSSProperties | undefined {
  const pieces = piecesOf(given, theme);
  return pieces.length === 0 ? undefined : inOrder(pieces);
}
