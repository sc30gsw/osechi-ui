import type { JSX } from "@solidjs/web";
import { isRecord } from "#/src/box-mod.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { declarationsIn, writtenStyle } from "#/src/css-syntax.ts";

export function readPerPart<Value>(
  parts: readonly string[],
  read: (part: string) => Value,
): Readonly<Record<string, Value>> {
  const record: Record<string, Value> = {};
  for (const part of parts) {
    Object.defineProperty(record, part, { enumerable: true, get: () => read(part) });
  }
  return record;
}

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

export function classOf(
  given: unknown,
  part: string,
  theme: OsechiTheme,
  props: object,
): JSX.ClassValue {
  const value = partsOf(given, theme, props)[part];
  return isClassValue(value) ? value : undefined;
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

export type Style = JSX.CSSProperties | string;

type Declaration = readonly [property: string, value: string | number];

const spaceThatKeepsAnEmptyCustomProperty = " ";

function presentEntries(style: JSX.CSSProperties): Declaration[] {
  return Object.entries(style).flatMap(([property, value]): Declaration[] =>
    value === undefined || value === null ? [] : [[property, value]],
  );
}

function writtenDeclarations(style: Style): string[] {
  return typeof style === "string"
    ? [writtenStyle(style)]
    : presentEntries(style).map(([property, value]) => `${property}:${value}`);
}

export function objectStyleOf(style: unknown): JSX.CSSProperties {
  if (typeof style !== "string") return stylesOf(style);
  return inOrder(
    declarationsIn(style).flatMap(([property, value]) => {
      if (property.startsWith("--")) {
        return [{ [property]: value === "" ? spaceThatKeepsAnEmptyCustomProperty : value }];
      }
      return value === "" ? [] : [{ [property.toLowerCase()]: value }];
    }),
  );
}

function piecesOf(given: unknown, theme: OsechiTheme): Style[] {
  if (Array.isArray(given)) return given.flatMap((each: unknown) => piecesOf(each, theme));
  if (typeof given === "function") return piecesOf(applied(given, theme), theme);
  if (typeof given === "string") return [given];
  return isRecord(given) ? [stylesOf(given)] : [];
}

export function inOrder(objects: readonly JSX.CSSProperties[]): JSX.CSSProperties {
  const merged: JSX.CSSProperties = {};
  for (const [property, value] of objects.flatMap(presentEntries)) {
    Reflect.deleteProperty(merged, property);
    Reflect.set(merged, property, value);
  }
  return merged;
}

export function mergedStyle(pieces: readonly (Style | undefined)[]): Style | undefined {
  const given = pieces.filter((piece) => piece !== undefined);
  if (given.length === 0) return undefined;
  if (given.some((piece) => typeof piece === "string"))
    return given.flatMap(writtenDeclarations).join(";");
  return inOrder(given.map(stylesOf));
}

export function styleOf(given: unknown, theme: OsechiTheme): Style | undefined {
  return mergedStyle(piecesOf(given, theme));
}

export function withConsumerStyle(
  own: JSX.CSSProperties,
  consumer?: Style,
  kept: JSX.CSSProperties = {},
): Style | undefined {
  if (
    consumer === undefined &&
    Object.keys(own).length === 0 &&
    presentEntries(kept).length === 0
  ) {
    return undefined;
  }
  return mergedStyle([own, consumer, kept]);
}
