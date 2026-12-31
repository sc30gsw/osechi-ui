import type { JSX } from "@solidjs/web";
import type { OsechiComputedColorScheme } from "#/src/computed-color-scheme.ts";
import { childRuleLayer } from "#/src/layers.ts";
import type { tokens } from "#/src/tokens.stylex.ts";
import type { VariableRow, Variables } from "#/src/variables.ts";

export type Scale =
  | "spacing"
  | "font-size"
  | "line-height"
  | "radius"
  | "color"
  | "container-size"
  | "shadow"
  | "control-height"
  | "control-padding"
  | "divider-size"
  | "drawer-size"
  | "loader-size"
  | "modal-size"
  | "progress-size";

type Token = Extract<keyof typeof tokens, string>;

export type PropertyRow = {
  readonly property: keyof JSX.CSSProperties;
  readonly kind: "length" | "raw" | "border";
  readonly scale?: Scale;
  readonly keywords?: Readonly<Record<string, Token>>;
  readonly within?: string;
};

const fontFamilyKeywords = {
  text: "--osechi-font-family",
  mono: "--osechi-font-family-monospace",
  monospace: "--osechi-font-family-monospace",
  heading: "--osechi-font-family-headings",
  headings: "--osechi-font-family-headings",
} as const satisfies Record<string, Token>;

type AliasRow = { readonly aliasOf: string };

export const stylePropClassPrefix = "sx";
export const libraryStyleMark = "data-osechi-rules";

export const transitionStopRules = "transition-stop";
export const pixelsPerRem = 16;

export const breakpointWidths = {
  xs: "36em",
  sm: "48em",
  md: "62em",
  lg: "75em",
  xl: "88em",
} as const;

export const stylePropTable = {
  m: { property: "margin", kind: "length", scale: "spacing" },
  mx: { property: "margin-inline", kind: "length", scale: "spacing", within: "m" },
  my: { property: "margin-block", kind: "length", scale: "spacing", within: "m" },
  mt: { property: "margin-top", kind: "length", scale: "spacing", within: "my" },
  mb: { property: "margin-bottom", kind: "length", scale: "spacing", within: "my" },
  ml: { property: "margin-left", kind: "length", scale: "spacing", within: "mx" },
  mr: { property: "margin-right", kind: "length", scale: "spacing", within: "mx" },
  ms: { property: "margin-inline-start", kind: "length", scale: "spacing", within: "mx" },
  me: { property: "margin-inline-end", kind: "length", scale: "spacing", within: "mx" },
  mis: { aliasOf: "ms" },
  mie: { aliasOf: "me" },
  p: { property: "padding", kind: "length", scale: "spacing" },
  px: { property: "padding-inline", kind: "length", scale: "spacing", within: "p" },
  py: { property: "padding-block", kind: "length", scale: "spacing", within: "p" },
  pt: { property: "padding-top", kind: "length", scale: "spacing", within: "py" },
  pb: { property: "padding-bottom", kind: "length", scale: "spacing", within: "py" },
  pl: { property: "padding-left", kind: "length", scale: "spacing", within: "px" },
  pr: { property: "padding-right", kind: "length", scale: "spacing", within: "px" },
  ps: { property: "padding-inline-start", kind: "length", scale: "spacing", within: "px" },
  pe: { property: "padding-inline-end", kind: "length", scale: "spacing", within: "px" },
  pis: { aliasOf: "ps" },
  pie: { aliasOf: "pe" },
  w: { property: "width", kind: "length", scale: "spacing" },
  miw: { property: "min-width", kind: "length", scale: "spacing" },
  maw: { property: "max-width", kind: "length", scale: "spacing" },
  h: { property: "height", kind: "length", scale: "spacing" },
  mih: { property: "min-height", kind: "length", scale: "spacing" },
  mah: { property: "max-height", kind: "length", scale: "spacing" },
  c: { property: "color", kind: "raw", scale: "color" },
  bg: { property: "background", kind: "raw", scale: "color" },
  bgsz: { property: "background-size", kind: "length", within: "bg" },
  bgp: { property: "background-position", kind: "raw", within: "bg" },
  bgr: { property: "background-repeat", kind: "raw", within: "bg" },
  bga: { property: "background-attachment", kind: "raw", within: "bg" },
  opacity: { property: "opacity", kind: "raw" },
  ff: { property: "font-family", kind: "raw", keywords: fontFamilyKeywords },
  fz: { property: "font-size", kind: "length", scale: "font-size" },
  fw: { property: "font-weight", kind: "raw" },
  lts: { property: "letter-spacing", kind: "length" },
  ta: { property: "text-align", kind: "raw" },
  lh: { property: "line-height", kind: "raw", scale: "line-height" },
  fs: { property: "font-style", kind: "raw" },
  tt: { property: "text-transform", kind: "raw" },
  td: { property: "text-decoration", kind: "raw" },
  bd: { property: "border", kind: "border" },
  bdrs: { property: "border-radius", kind: "length", scale: "radius" },
  pos: { property: "position", kind: "raw" },
  inset: { property: "inset", kind: "length" },
  top: { property: "top", kind: "length", within: "inset" },
  left: { property: "left", kind: "length", within: "inset" },
  bottom: { property: "bottom", kind: "length", within: "inset" },
  right: { property: "right", kind: "length", within: "inset" },
  display: { property: "display", kind: "raw" },
  flex: { property: "flex", kind: "raw" },
} as const satisfies Record<string, PropertyRow | AliasRow>;

type HiddenAtAWidth = { className: string; query: (width: string) => string };
type HiddenInAScheme = { className: string; scheme: OsechiComputedColorScheme };

const visibilityTable = {
  hiddenFrom: { className: "hidden-from", query: (width: string) => `(min-width: ${width})` },
  visibleFrom: { className: "visible-from", query: (width: string) => `(width < ${width})` },
  lightHidden: { className: "light-hidden", scheme: "light" },
  darkHidden: { className: "dark-hidden", scheme: "dark" },
} satisfies Record<string, HiddenAtAWidth | HiddenInAScheme>;

export const baseKey = "base";

export const cssWideKeywords = ["initial", "inherit", "revert", "revert-layer"] as const;

export type CssWideKeyword = (typeof cssWideKeywords)[number];

const inheritedProperties: ReadonlySet<string> = new Set([
  "color",
  "font-family",
  "font-size",
  "font-style",
  "font-weight",
  "letter-spacing",
  "line-height",
  "text-align",
  "text-transform",
]);

export function takesAClass(property: string, keyword: CssWideKeyword): boolean {
  return keyword !== "initial" || inheritedProperties.has(property);
}

export function keywordsWithAClass(property: string): CssWideKeyword[] {
  return cssWideKeywords.filter((keyword) => takesAClass(property, keyword));
}

const keywordAliases = new Map<string, CssWideKeyword>([["-moz-initial", "initial"]]);

type Rows = typeof stylePropTable;
export type StylePropRows = Rows;
export type VisibilityRows = typeof visibilityTable;
export type StylePropName = keyof Rows;
type CanonicalStylePropName = {
  [Name in StylePropName]: Rows[Name] extends AliasRow ? never : Name;
}[StylePropName];
export type RowOf<Name extends StylePropName> = Rows[Name] extends {
  aliasOf: infer Target extends StylePropName;
}
  ? Rows[Target]
  : Rows[Name];
type LibraryBreakpoint = keyof typeof breakpointWidths;

/**
 * Each key names a breakpoint that a style prop, `hiddenFrom`, `visibleFrom` and `createMatches` take. A theme's `breakpoints` adds one at run time; to type it, add its name as a key set to `true`: `declare module "@osechi/core" { interface OsechiBreakpoints { tablet: true } }`.
 *
 * @public
 */
export interface OsechiBreakpoints extends Record<LibraryBreakpoint, true> {}

export type Breakpoint = Extract<keyof OsechiBreakpoints, string>;

export type BreakpointSet = {
  readonly id: string | undefined;
  readonly widths: readonly (readonly [name: string, width: string])[];
};

export const libraryBreakpoints: BreakpointSet = {
  id: undefined,
  widths: Object.entries(breakpointWidths),
};

export type ResponsiveKey = typeof baseKey | Breakpoint;
export type VisibilityPropName = keyof VisibilityRows;
export type VisibilityValue<Name extends VisibilityPropName> = Name extends VisibilityPropName
  ? VisibilityRows[Name] extends HiddenAtAWidth
    ? Breakpoint
    : boolean
  : never;
type DisplayStylePropName = {
  [Name in StylePropName]: RowOf<Name> extends { property: "display" } ? Name : never;
}[StylePropName];

function isStylePropName(name: string): name is StylePropName {
  return Object.hasOwn(stylePropTable, name);
}

function isCanonical(name: StylePropName): name is CanonicalStylePropName {
  return !("aliasOf" in stylePropTable[name]);
}

function isLibraryBreakpoint(name: string): name is LibraryBreakpoint {
  return Object.hasOwn(breakpointWidths, name);
}

function isVisibilityPropName(name: string): name is VisibilityPropName {
  return Object.hasOwn(visibilityTable, name);
}

export const stylePropNames = Object.keys(stylePropTable).filter(isStylePropName);
export const canonicalStylePropNames = stylePropNames.filter(isCanonical);
export const breakpoints = Object.keys(breakpointWidths).filter(isLibraryBreakpoint);
export const responsiveKeys: ResponsiveKey[] = [baseKey, ...breakpoints];
export const visibilityPropNames = Object.keys(visibilityTable).filter(isVisibilityPropName);
export function variableProperty(name: string): `--${string}` {
  return `--${name}`;
}

export function canonicalOf(name: StylePropName): CanonicalStylePropName {
  if (isCanonical(name)) return name;
  return stylePropTable[name].aliasOf;
}

export type DisplayPropName = DisplayStylePropName | VisibilityPropName;

export const stylePropKeys = [...stylePropNames, ...visibilityPropNames];

function shorthandDepth(name: CanonicalStylePropName): number {
  const row = stylePropTable[name];
  return "within" in row ? 1 + shorthandDepth(row.within) : 0;
}

function keysOf({ widths }: BreakpointSet): string[] {
  return [baseKey, ...widths.map(([name]) => name)];
}

function responsiveClass(name: string, key: string, set: BreakpointSet): string {
  const className = `${stylePropClassPrefix}-${name}`;
  if (set.id === undefined) return key === baseKey ? className : `${className}-${key}`;
  return `${className}-${set.id}-${keysOf(set).indexOf(key)}`;
}

export function cssWideKeywordOf(value: string): CssWideKeyword | undefined {
  const keyword = value.trim().toLowerCase();
  return cssWideKeywords.find((each) => each === keyword) ?? keywordAliases.get(keyword);
}

export function keywordClass(className: string, keyword: CssWideKeyword): string {
  return `${className}-${keyword}`;
}

export function stylePropClass(
  name: CanonicalStylePropName,
  key: string,
  set = libraryBreakpoints,
): string {
  return responsiveClass(name, key, set);
}

export function variableClass(name: string, key: string, set = libraryBreakpoints): string {
  return responsiveClass(name, key, set);
}

export function containerVariableClass(name: string, scope: string, slot: number): string {
  return `${variableClass(name, baseKey)}-c${scope}-${slot}`;
}

function visibilityClassesOf(name: VisibilityPropName, set: BreakpointSet): Map<unknown, string> {
  const row: HiddenAtAWidth | HiddenInAScheme = visibilityTable[name];
  return new Map<unknown, string>(
    "query" in row
      ? set.widths.map(([breakpoint]) => [
          breakpoint,
          responsiveClass(row.className, breakpoint, set),
        ])
      : [[true, `${stylePropClassPrefix}-${row.className}`]],
  );
}

export function visibilityClass(
  name: VisibilityPropName,
  given: VisibilityValue<VisibilityPropName> | null | undefined,
  set = libraryBreakpoints,
): string | undefined {
  return visibilityClassesOf(name, set).get(given);
}

export const visibilityClasses = visibilityPropNames.flatMap((name) => [
  ...visibilityClassesOf(name, libraryBreakpoints).values(),
]);

const hidingAtAWidth = `${stylePropClassPrefix}-hidden`;

function hidingPropertyOf(name: VisibilityPropName): `--${string}` {
  const row: HiddenAtAWidth | HiddenInAScheme = visibilityTable[name];
  return "query" in row ? `--${hidingAtAWidth}` : `--${stylePropClassPrefix}-${row.className}`;
}

export function hidingProperties(
  props: { readonly [Name in VisibilityPropName]?: unknown },
  set: BreakpointSet,
): readonly `--${string}`[] {
  const hiding = visibilityPropNames.filter((name) =>
    visibilityClassesOf(name, set).has(props[name]),
  );
  return [...new Set(hiding.map(hidingPropertyOf))];
}

export const hiddenInAScheme = visibilityPropNames.flatMap((name) => {
  const row: HiddenAtAWidth | HiddenInAScheme = visibilityTable[name];
  const className = `${stylePropClassPrefix}-${row.className}`;
  return "scheme" in row ? [{ scheme: row.scheme, className, property: `--${className}` }] : [];
});

function media(query: string, rules: string[]): string {
  return `@media ${query}{\n${rules.join("\n")}\n}`;
}

export function registrationRule(className: string): string {
  return `@property --${className}{syntax:"*";inherits:false}`;
}

export function readerRule(className: string, property: string): string {
  return `.${className}{${property}:var(--${className})}`;
}

type Reader = { name: string; property: string; responsive: boolean };

function rowsOf(variables: readonly Variables[]): [name: string, row: VariableRow][] {
  return [...new Map(variables.flatMap(({ rows }) => Object.entries(rows)))];
}

function variableReaderGroups(variables: readonly Variables[]): Reader[][] {
  return [false, true].map((longhands) =>
    rowsOf(variables)
      .filter(([, { within }]) => (within !== undefined) === longhands)
      .map(([name, row]) => ({
        name,
        property: row.property ?? variableProperty(name),
        responsive: row.responsive,
      })),
  );
}

function stylePropReaderGroups(): Reader[][] {
  const depths = [...new Set(canonicalStylePropNames.map(shorthandDepth))].sort(
    (shallower, deeper) => shallower - deeper,
  );
  return depths.map((depth) =>
    canonicalStylePropNames
      .filter((name) => shorthandDepth(name) === depth)
      .map((name) => ({
        name,
        property: stylePropTable[name].property,
        responsive: true,
      })),
  );
}

export function classesOfVariable(
  name: string,
  { responsive }: Pick<VariableRow, "responsive">,
): string[] {
  return (responsive ? responsiveKeys : [baseKey]).map((key) => variableClass(name, key));
}

function readersAtEveryBreakpoint(group: Reader[], set: BreakpointSet): string[] {
  const read =
    (key: string) =>
    ({ name, property }: Reader): string[] => {
      const className = responsiveClass(name, key, set);
      return [
        readerRule(className, property),
        ...(property.startsWith("--")
          ? []
          : keywordsWithAClass(property).map(
              (keyword) => `.${keywordClass(className, keyword)}{${property}:${keyword}}`,
            )),
      ];
    };
  const responsive = group.filter((reader) => reader.responsive);
  return [
    ...group.flatMap(read(baseKey)),
    ...(responsive.length === 0
      ? []
      : set.widths.map(([breakpoint, width]) =>
          media(`(min-width: ${width})`, responsive.flatMap(read(breakpoint))),
        )),
  ];
}

function childRules(variables: readonly Variables[]): string[] {
  return rowsOf(variables).flatMap(([name, row]) =>
    (row.children ?? []).map(({ media: query, when = "", path, set }) => {
      const declarations = Object.entries(set(`var(${variableProperty(name)})`))
        .map(([property, value]) => `${property}:${value}`)
        .join(";");
      const rule = `.${variableClass(name, baseKey)}${when}>${path.join(">")}{${declarations}}`;
      return query === undefined ? rule : media(query, [rule]);
    }),
  );
}

function readerRules(groups: Reader[][], set: BreakpointSet): string[] {
  const registrations = groups
    .flat()
    .flatMap(({ name, responsive }) =>
      (responsive ? keysOf(set) : [baseKey]).map((key) =>
        registrationRule(responsiveClass(name, key, set)),
      ),
    );
  return [...registrations, ...groups.flatMap((group) => readersAtEveryBreakpoint(group, set))];
}

function childRuleBlock(variables: readonly Variables[]): string {
  return `@layer ${childRuleLayer}{\n${childRules(variables).join("\n")}\n}`;
}

export function variableRules(variables: readonly Variables[]): string {
  return [
    childRuleBlock(variables),
    ...readerRules(variableReaderGroups(variables), libraryBreakpoints),
  ].join("\n");
}

function visibilityRules(set: BreakpointSet): string[] {
  return visibilityPropNames.flatMap((name) => {
    const row: HiddenAtAWidth | HiddenInAScheme = visibilityTable[name];
    return "query" in row
      ? set.widths.map(([breakpoint, width]) =>
          media(row.query(width), [
            `.${responsiveClass(row.className, breakpoint, set)}{--${hidingAtAWidth}:none;display:var(--${hidingAtAWidth})}`,
          ]),
        )
      : [];
  });
}

export function breakpointRules(variables: readonly Variables[], set: BreakpointSet): string {
  const groups = [...variableReaderGroups(variables), ...stylePropReaderGroups()].map((group) =>
    group.filter(({ responsive }) => responsive),
  );
  return [...readerRules(groups, set), ...visibilityRules(set)].join("\n");
}

export function stylePropRules(variables: readonly Variables[]): string {
  return [
    childRuleBlock(variables),
    ...readerRules(
      [...variableReaderGroups(variables), ...stylePropReaderGroups()],
      libraryBreakpoints,
    ),

    registrationRule(hidingAtAWidth),
    ...visibilityRules(libraryBreakpoints),
  ].join("\n");
}
