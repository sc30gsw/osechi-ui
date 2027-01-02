import { pixelsInRem, remOf } from "#/src/scale.ts";
import type { JSX } from "@solidjs/web";
import { createMemo } from "solid-js";
import {
  baseKey,
  type Breakpoint,
  type BreakpointSet,
  canonicalOf,
  containerVariableClass,
  cssWideKeywordOf,
  keywordClass,
  takesAClass,
  hidingProperties,
  libraryBreakpoints,
  type PropertyRow,
  type ResponsiveKey,
  type RowOf,
  type Scale,
  stylePropClass,
  stylePropKeys,
  type StylePropName,
  type StylePropRows,
  stylePropNames,
  stylePropTable,
  variableClass,
  visibilityClass,
  type VisibilityPropName,
  type VisibilityRows,
  type VisibilityValue,
  visibilityPropNames,
} from "#/src/style-prop-table.ts";
import type { BoxMod } from "#/src/box-mod.ts";
import type { ContainerQueries, Used } from "#/src/query-container.ts";
import type { QueryWidth } from "#/src/query-width.ts";
import { responsiveCoreVariables } from "#/src/core-variables.ts";
import { breakpointsOf } from "#/src/theme-breakpoints.ts";
import { type VariableRow, type Variables } from "#/src/variables.ts";
import { fallbackColourOf } from "#/src/fallback-colours.ts";
import { isTextColour, parseColor, textColours } from "#/src/color-table.ts";
import { getThemeColor } from "#/src/color-functions.ts";
import type { Style } from "#/src/styles-api.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { ownValueOf } from "#/src/own-value.ts";
import { covers, overlaps } from "#/src/property-overlap.ts";
import { isPaletteOf, shadeCountsOf } from "#/src/theme-palettes.ts";
import { tokenOf } from "#/src/theme-scales.ts";
import { declarable, mapWords, rewrittenOn } from "#/src/css-syntax.ts";
import type { tokens } from "#/src/tokens.stylex.ts";

const colorScale = "color" satisfies Scale;
const spacingScale = "spacing" satisfies Scale;

type Absent = null | undefined;
type TokenKey<Name, Of extends Scale> = Name extends `--osechi-${Of}-${infer Key}` ? Key : never;
export type ScaleKey<Of extends Scale> = TokenKey<Extract<keyof typeof tokens, string>, Of>;
type ValueOf<Row> = Row extends PropertyRow
  ? | NonNullable<JSX.CSSProperties[Row["property"]]>
    | (Row["kind"] extends "length" | "border" ? number : never)
    | (Row extends { scale: infer Of extends Scale } ? ScaleKey<Of> : never)
  : never;

export type StyleProp<V> = V | Absent | { [Key in ResponsiveKey]?: V | Absent };

/** A key of a token scale, a number of pixels written in rem, or any CSS length. */
export type ScaleValue<Of extends Scale> = ScaleKey<Of> | number | (string & {});

export type Spacing = ScaleValue<"spacing">;

/**
 * A value for every width, or values keyed by the container width each applies from: a length
 * such as `"40em"`, or a breakpoint, which stands for the theme's width for it, its `em` taken
 * as `rem`.
 */
export type ContainerProp<V> =
  | V
  | Absent
  | { [Key in typeof baseKey | Breakpoint | QueryWidth]?: V | Absent };

type Keyed<V> = V | Absent | Readonly<Record<string, V | Absent>>;

type DefaultValue<Row extends VariableRow> = Row extends {
  kind: "length";
  scale: infer Of extends Scale;
}
  ? ScaleValue<Of>
  : Row extends { kind: "length" }
    ? number | (string & {})
    : string | number;

export type VariableProp<
  Of extends Variables,
  Name extends keyof Of["rows"],
  Value = DefaultValue<Of["rows"][Name]>,
> = Of["rows"][Name]["responsive"] extends true ? StyleProp<Value> : Value | Absent;

export type GapProps<
  Of extends Variables,
  Gap extends keyof Of["rows"],
  RowGap extends keyof Of["rows"],
  ColumnGap extends keyof Of["rows"],
> = {
  /** `rowGap` and `columnGap` override it. */
  gap?: VariableProp<Of, Gap>;
  rowGap?: VariableProp<Of, RowGap>;
  columnGap?: VariableProp<Of, ColumnGap>;
};

export type GridTypeProps<Media extends object, Container extends object> =
  | ({
      /** `media` keys responsive values by the viewport's width; `container` keys them by the grid's own width, through container queries. */
      type?: "media";
    } & Media)
  | ({
      type: "container";
    } & Container);

export type GridType = NonNullable<GridTypeProps<object, object>["type"]>;

export type GridTypeVariableProp<
  Type extends GridType,
  Of extends Variables,
  Name extends keyof Of["rows"],
  Value = DefaultValue<Of["rows"][Name]>,
> = { media: VariableProp<Of, Name, Value>; container: ContainerProp<Value> }[Type];

export type VariableValue = Keyed<string | number>;

export type ResolvedVariables = Resolved & { readonly used: readonly Used[] };

type StylePropsOf<Table extends StylePropRows> = {
  -readonly [Name in keyof Table]?: StyleProp<ValueOf<RowOf<Name & StylePropName>>>;
};
type VisibilityPropsOf<Table extends VisibilityRows> = {
  -readonly [Name in keyof Table]?: VisibilityValue<Name & VisibilityPropName> | Absent;
};

export type StyleProps = StylePropsOf<StylePropRows> & VisibilityPropsOf<VisibilityRows>;

export type Resolved = {
  readonly classes: readonly string[];
  readonly properties: Readonly<Record<`--${string}`, string>>;
  readonly mod: BoxMod;
};

export type Resolver = {
  readonly keys: readonly string[];
  readonly resolved: () => Resolved;
};

export type VariableSource<Props, Context = undefined> =
  | Exclude<keyof Props & string, keyof StyleProps>
  | ((props: Props, theme: OsechiTheme, context: Context) => VariableValue);

function keyedEntries(
  value: VariableValue,
  keys: readonly string[],
): [key: string, written: string | number][] {
  const given = declarable(value);
  if (given === undefined) return [];
  if (typeof given !== "object") return [[baseKey, given]];
  const keyed: Partial<Record<string, string | number | Absent>> = given;
  return [baseKey, ...keys].flatMap((key): [string, string | number][] => {
    const each = declarable(keyed[key]);
    return each === undefined ? [] : [[key, each]];
  });
}

function namesIn({ widths }: BreakpointSet): string[] {
  return widths.map(([name]) => name);
}

export function declaresAValue(value: VariableValue): boolean {
  return keyedEntries(value, []).length > 0;
}

export function cssValue(
  row: Pick<PropertyRow, "kind" | "scale">,
  written: string | number,
  theme: OsechiTheme = {},
): string {
  if (typeof written === "number") {
    return row.kind === "length" ? remOf(written) : String(written);
  }
  const token = row.scale === undefined ? undefined : tokenOf(row.scale, written, theme);
  if (token !== undefined) return `var(${token})`;
  return row.kind === "length" && written.trim() !== "" ? mapWords(written, pixelsInRem) : written;
}

type Declared = { classes: string[]; properties: Record<`--${string}`, string> };

function declare(
  into: Declared,
  className: string,
  value: string,
  property: string | undefined,
): void {
  const keyword = property === undefined ? undefined : cssWideKeywordOf(value);
  if (property !== undefined && keyword !== undefined && takesAClass(property, keyword)) {
    into.classes.push(keywordClass(className, keyword));
    return;
  }
  into.classes.push(className);
  into.properties[`--${className}`] = keyword ?? value;
}

function negatedTokenOf(written: string, theme: OsechiTheme): string | undefined {
  const token = written.startsWith("-")
    ? tokenOf(spacingScale, written.slice(1), theme)
    : undefined;
  return token === undefined ? undefined : `calc(var(${token}) * -1)`;
}

function colourOf(written: string, theme: OsechiTheme): string {
  const isColour = parseColor(written, shadeCountsOf(theme)) !== undefined;
  const fallback = isColour ? undefined : fallbackColourOf(written);
  if (fallback !== undefined) return fallback;
  const token = tokenOf(colorScale, written, theme);
  if (token !== undefined) return `var(${token})`;
  if (isTextColour(written)) return textColours[written];
  return isColour ? getThemeColor(written, theme) : written;
}

type BorderPlace = "style" | "width";

const lineStyles: ReadonlySet<string> = new Set([
  "none",
  "hidden",
  "dotted",
  "dashed",
  "solid",
  "double",
  "groove",
  "ridge",
  "inset",
  "outset",
]);

const lineWidthKeywords: ReadonlySet<string> = new Set(["thin", "medium", "thick"]);

const lineWidthLength = /^(?:[-+]?\.?\d|(?:calc|min|max|clamp)\()/i;

function borderPlaceOf(word: string): BorderPlace | undefined {
  const lower = word.toLowerCase();
  if (lineStyles.has(lower)) return "style";
  return lineWidthKeywords.has(lower) || lineWidthLength.test(word) ? "width" : undefined;
}

function borderOf(written: string, theme: OsechiTheme): string {
  const namesPalette = isPaletteOf(theme);
  const taken = new Set<BorderPlace | undefined>();
  mapWords(written, (word) => {
    if (!namesPalette(word)) taken.add(borderPlaceOf(word));
    return word;
  });
  return mapWords(written, (word) => {
    const place = borderPlaceOf(word);
    if (place === undefined || !namesPalette(word) || taken.has(place)) {
      return colourOf(pixelsInRem(word), theme);
    }
    taken.add(place);
    return word;
  });
}

function stylePropValue(row: PropertyRow, written: string | number, theme: OsechiTheme): string {
  if (typeof written === "number") {
    return cssValue({ kind: row.kind === "raw" ? row.kind : "length" }, written);
  }
  if (row.kind === "border") return borderOf(written, theme);
  const keyword = ownValueOf(row.keywords, written);
  if (keyword !== undefined) return `var(${keyword})`;
  if (row.scale === undefined) return written;
  if (row.scale === colorScale) return colourOf(written, theme);
  const token = tokenOf(row.scale, written, theme);
  if (token !== undefined) return `var(${token})`;
  const negated = row.scale === spacingScale ? negatedTokenOf(written, theme) : undefined;
  return negated ?? (row.kind === "length" ? mapWords(written, pixelsInRem) : written);
}

export function resolveStyleProps(props: StyleProps, theme: OsechiTheme): Resolved {
  const values = new Map<string, { value: string; property: string }>();
  const breakpoints = breakpointsOf(theme);
  for (const name of stylePropNames) {
    const canonical = canonicalOf(name);
    for (const [key, written] of keyedEntries(props[name], namesIn(breakpoints))) {
      const row = stylePropTable[canonical];
      values.set(stylePropClass(canonical, key, breakpoints), {
        value: stylePropValue(row, written, theme),
        property: row.property,
      });
    }
  }
  const declared: Declared = { classes: [], properties: {} };
  for (const [className, { value, property }] of values) {
    declare(declared, className, value, property);
  }
  for (const name of visibilityPropNames) {
    const className = visibilityClass(name, props[name], breakpoints);
    if (className !== undefined) declared.classes.push(className);
  }
  return { ...declared, mod: {} };
}

export function themedUnder(
  givenProps: () => readonly StyleProps[],
  themed: JSX.CSSProperties,
  theme: OsechiTheme,
): JSX.CSSProperties {
  const names = Object.keys(themed);
  if (names.length === 0) return themed;
  const kept = new Set(names);
  const over: JSX.CSSProperties = {};
  for (const props of givenProps()) {
    for (const name of stylePropNames) {
      const row = stylePropTable[canonicalOf(name)];
      const written = declarable<unknown>(props[name]);
      if (typeof written !== "string" && typeof written !== "number") continue;
      for (const covered of names.filter((under) => covers(row.property, under))) {
        kept.delete(covered);
      }
      if ([...kept, ...Object.keys(over)].some((under) => overlaps(row.property, under))) {
        Reflect.set(over, row.property, stylePropValue(row, written, theme));
      }
    }
  }
  return {
    ...Object.fromEntries(Object.entries(themed).filter(([name]) => kept.has(name))),
    ...over,
  };
}

function hiddenOver(display: string, props: StyleProps, theme: OsechiTheme): string {
  return hidingProperties(props, breakpointsOf(theme)).reduce(
    (shown, property) => `var(${property},${shown})`,
    display,
  );
}

export function hiddenOverStyles(
  style: JSX.CSSProperties,
  props: StyleProps,
  theme: OsechiTheme,
): JSX.CSSProperties {
  return typeof style.display === "string" && style.display.trim() !== ""
    ? { ...style, display: hiddenOver(style.display, props, theme) }
    : style;
}

export function hiddenOverDisplay(
  style: Style | undefined,
  props: StyleProps,
  theme: OsechiTheme,
): Style | undefined {
  if (style === undefined || hidingProperties(props, breakpointsOf(theme)).length === 0)
    return style;
  return typeof style === "string"
    ? rewrittenOn("display", style, (display) => hiddenOver(display, props, theme))
    : hiddenOverStyles(style, props, theme);
}

export function stylePropResolver(props: StyleProps, theme: () => OsechiTheme): Resolver {
  return { keys: stylePropKeys, resolved: createMemo(() => resolveStyleProps(props, theme())) };
}

export function eachValue<V extends string | number>(
  value: Keyed<V>,
  write: (given: V) => string | undefined,
): Keyed<string> {
  const given = declarable(value);
  if (given === undefined) return undefined;
  if (typeof given !== "object") return write(given);
  return Object.fromEntries(
    Object.entries(given).map(([key, each]) => {
      const kept = declarable(each);
      return [key, kept === undefined ? kept : write(kept)];
    }),
  );
}

export function withBase<V extends string | number>(value: Keyed<V>, base: V): Keyed<V> {
  const given = declarable(value);
  if (given === undefined) return base;
  if (typeof given !== "object") return given;
  return { ...given, [baseKey]: declarable(given[baseKey]) ?? base };
}

const coreRows = new Set(responsiveCoreVariables.flatMap(({ rows }) => Object.values(rows)));

function placed(
  name: string,
  row: VariableRow,
  value: VariableValue,
  queries: ContainerQueries | undefined,
  theme: OsechiTheme,
): [className: string, written: string | number, slot: number | undefined][] {
  if (!row.responsive || queries === undefined) {
    const breakpoints =
      row.responsive && coreRows.has(row) ? breakpointsOf(theme) : libraryBreakpoints;
    return keyedEntries(value, row.responsive ? namesIn(breakpoints) : []).map(([key, written]) => [
      variableClass(name, key, breakpoints),
      written,
      undefined,
    ]);
  }
  const slots = queries.widths.map(([key]) => key);
  return keyedEntries(value, slots).map(([key, written]) => {
    if (key === baseKey) return [variableClass(name, baseKey), written, undefined];
    const slot = slots.indexOf(key);
    return [containerVariableClass(name, queries.scope, slot), written, slot];
  });
}

function isVariableValue(value: unknown): value is VariableValue {
  return ["string", "number", "object"].includes(typeof value);
}

function variableValue(row: VariableRow, written: string | number, theme: OsechiTheme): string {
  return typeof written === "string" && row.scale === colorScale
    ? colourOf(written, theme)
    : cssValue(row, written, theme);
}

export function resolveVariables(
  variables: Variables,
  values: Readonly<Record<string, unknown>>,
  queries: ContainerQueries | undefined,
  leaveOut: (row: VariableRow) => boolean,
  theme: OsechiTheme,
): ResolvedVariables {
  const declared: Declared = { classes: [], properties: {} };
  const used: Used[] = [];
  for (const [name, row] of Object.entries(variables.rows)) {
    if (leaveOut(row)) continue;
    const value = values[name];
    const keyed = isVariableValue(value) ? value : undefined;
    for (const [className, written, slot] of placed(name, row, keyed, queries, theme)) {
      declare(declared, className, variableValue(row, written, theme), row.property);
      if (slot !== undefined) used.push([name, slot]);
    }
  }
  return { ...declared, mod: {}, used };
}

export function baseVariables(
  variables: Variables,
  values: Readonly<Record<string, unknown>>,
  theme: OsechiTheme,
): Readonly<Record<`--${string}`, string>> {
  return Object.fromEntries(
    Object.entries(variables.rows).flatMap(([name, row]) => {
      const value = values[name];
      const [first] = keyedEntries(isVariableValue(value) ? value : undefined, []);
      if (first === undefined) return [];
      const [, written] = first;
      const css = variableValue(row, written, theme);
      const keyword = row.property === undefined ? undefined : cssWideKeywordOf(css);
      return keyword === undefined ? [[`--${name}`, css]] : [];
    }),
  );
}

export function givenValues<Props, Context>(
  from: Readonly<Record<string, VariableSource<Props, Context>>>,
  props: Props,
  theme: OsechiTheme,
  context: () => Context,
): Readonly<Record<string, unknown>> {
  return Object.fromEntries(
    Object.entries(from).map(([name, source]) => [
      name,
      typeof source === "string" ? props[source] : source(props, theme, context()),
    ]),
  );
}

export function variablesResolver<Props extends Readonly<Record<string, unknown>>, Context>(
  variables: Variables,
  from: Readonly<Record<string, VariableSource<Props, Context>>>,
  props: Props,
  theme: () => OsechiTheme,
  queries: (() => ContainerQueries | undefined) | undefined,
  report: ((used: () => readonly Used[]) => void) | undefined,
  context?: () => Context,
): Resolver {
  const resolved = createMemo(() =>
    resolveVariables(
      variables,
      givenValues(from, props, theme(), () => context?.() as Context),
      queries?.(),
      (row) => props.unstyled === true && row.children !== undefined,
      theme(),
    ),
  );
  report?.(() => resolved().used);
  return {
    keys: Object.values(from).filter((source) => typeof source === "string"),
    resolved,
  };
}
