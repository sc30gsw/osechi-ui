import type { JSX } from "@solidjs/web";
import { isRecord } from "#/src/box-mod.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";

export type PartRecord<Styles, V> = { readonly [Part in keyof Styles]?: V };

export type ThemeForm<Props, R> = R | ((theme: OsechiTheme, props: Props) => R);

export type CustomProperties = { readonly [Name: `--${string}`]: string | undefined };

export type ObjectStyle =
  | JSX.CSSProperties
  | undefined
  | ((theme: OsechiTheme) => ObjectStyle)
  | readonly ObjectStyle[];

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

export type Style = JSX.CSSProperties | string;

type Declaration = readonly [property: string, value: string | number];

const styleToken =
  /\/\*[\s\S]*?(?:\*\/|$)|(["'])(?:\\(?:\r\n|[\s\S])|(?!\1)[^\\\n\r\f])*(\1|[\n\r\f]|)|\\[\s\S]?|(?<![-\w\u0080-\uffff])url\(\s*(?!["'\s])(?:\\[\s\S]|[^\\)])*(\)?)|[^"'/;()[\]{}\\u]+|[\s\S]/gi;

const closerOf = new Map([
  ["(", ")"],
  ["[", "]"],
  ["{", "}"],
]);

function writtenToken([token, quote, quoteEnd, urlEnd]: RegExpMatchArray): string {
  if (token.startsWith("/*")) return " ";
  if (token === "\\") return "";
  if (quoteEnd === "") return `${token}${quote}`;
  return urlEnd === "" ? `${token})` : token;
}

const escapeAtEnd = /(?<!\\)(?:\\\\)*\\$/;

function trimmed(text: string): string {
  const inner = text.trim();
  return escapeAtEnd.test(inner) ? text.trimStart().slice(0, inner.length + 1) : inner;
}

function declarationsIn(text: string): (readonly [property: string, value: string])[] {
  const written = [""];
  const dropped = new Set<number>();
  const open: string[] = [];
  for (const match of text.matchAll(styleToken)) {
    const [token, quote, quoteEnd] = match;
    if (token === ";" && open.length === 0) {
      written.push("");
      continue;
    }
    const closer = closerOf.get(token);
    if (closer !== undefined) open.push(closer);
    else if (token === open.at(-1)) open.pop();
    if (quote !== undefined && quoteEnd !== quote && quoteEnd !== "") {
      dropped.add(written.length - 1);
    }
    written[written.length - 1] += writtenToken(match);
  }
  written[written.length - 1] += open.reverse().join("");
  return written.flatMap((declaration, index): (readonly [string, string])[] => {
    if (dropped.has(index)) return [];
    const colon = declaration.indexOf(":");
    const property = trimmed(declaration.slice(0, colon));
    const value = trimmed(declaration.slice(colon + 1));
    const valued = value !== "" || property.startsWith("--");
    return colon === -1 || property === "" || !valued ? [] : [[property, value]];
  });
}

function presentEntries(style: JSX.CSSProperties): Declaration[] {
  return Object.entries(style).flatMap(([property, value]): Declaration[] =>
    value === undefined || value === null ? [] : [[property, value]],
  );
}

function writtenDeclarations(style: Style): string[] {
  return (typeof style === "string" ? declarationsIn(style) : presentEntries(style)).map(
    ([property, value]) => `${property}:${value}`,
  );
}

export function objectStyleOf(style: unknown): JSX.CSSProperties {
  if (typeof style !== "string") return stylesOf(style);
  return inOrder(
    declarationsIn(style).flatMap(([property, value]) => {
      const kept = trimmed(value.replace(/!\s*important$/i, ""));
      if (property.startsWith("--")) return [{ [property]: kept === "" ? " " : kept }];
      return kept === "" ? [] : [{ [property.toLowerCase()]: kept }];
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
