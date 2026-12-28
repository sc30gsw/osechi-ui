import type { OsechiComputedColorScheme } from "#/src/computed-color-scheme.ts";
import { writtenColorScheme } from "#/src/color-scheme-states.ts";
import { hiddenInAScheme } from "#/src/style-prop-table.ts";
import { schemeToggles } from "#/src/color-table.ts";

/** @public */
export const colorSchemeAttribute = "data-osechi-color-scheme";

const cssColorSchemeOf = {
  light: "light",
  dark: "dark",
  auto: "light dark",
} as const;

/** @public */
export type OsechiColorScheme = keyof typeof cssColorSchemeOf;

export type ColorSchemeOptions = {
  /** The colour scheme while nothing is stored; `auto` follows the system. */
  defaultColorScheme?: OsechiColorScheme;
  forceColorScheme?: OsechiComputedColorScheme;
};

export const systemColorScheme = "auto" satisfies OsechiColorScheme;

export const defaultColorScheme = "light" satisfies OsechiComputedColorScheme;

/** @public */
export function isColorScheme(value: unknown): value is OsechiColorScheme {
  return typeof value === "string" && Object.hasOwn(cssColorSchemeOf, value);
}

function isComputedColorScheme(scheme: OsechiColorScheme): scheme is OsechiComputedColorScheme {
  return scheme !== systemColorScheme;
}

export const colorSchemes = Object.keys(cssColorSchemeOf).filter(isColorScheme);
const computedColorSchemes = colorSchemes.filter(isComputedColorScheme);

export function prefersColorScheme(scheme: OsechiComputedColorScheme): string {
  return `(prefers-color-scheme: ${scheme})`;
}

export function resolvedColorScheme(
  scheme: OsechiColorScheme,
  prefersDark: boolean,
): OsechiComputedColorScheme {
  return writtenColorScheme(scheme, prefersDark);
}

type Declarations = readonly (readonly [property: string, value: string])[];

type TokensPerScheme = Readonly<Record<OsechiComputedColorScheme, Declarations>>;

function where(scheme: OsechiColorScheme): string {
  return `[${colorSchemeAttribute}="${scheme}"]`;
}

function declared(declarations: Declarations): string {
  return declarations.map(([property, value]) => `${property}:${value}`).join(";");
}

function hiding(scheme: OsechiComputedColorScheme): Declarations {
  return hiddenInAScheme.map(({ scheme: hiddenIn, property }) => [
    property,
    hiddenIn === scheme ? "none" : "initial",
  ]);
}

function toggles(scheme: OsechiComputedColorScheme): Declarations {
  return computedColorSchemes.map((each) => [
    schemeToggles[each],
    each === scheme ? "" : "initial",
  ]);
}

function inScheme(scheme: OsechiComputedColorScheme, declarations: Declarations): string[] {
  const body = `{${declared(declarations)}}`;
  return [
    `${where(scheme)}${body}`,
    `@media ${prefersColorScheme(scheme)}{${where(systemColorScheme)}${body}}`,
  ];
}

export const schemeHidingRules: readonly string[] = [
  ...hiddenInAScheme.map(
    ({ className, property }) => `.${className}{display:var(${property},revert-layer)}`,
  ),
  `${hiddenInAScheme.map(({ className }) => `.${className}`).join("")}{display:none}`,
];

export function colorSchemeRules(tokens: TokensPerScheme): string {
  return [
    `:root{${declared([...hiding(defaultColorScheme), ...toggles(defaultColorScheme)])}}`,
    ...colorSchemes.map((scheme) => `${where(scheme)}{color-scheme:${cssColorSchemeOf[scheme]}}`),
    ...computedColorSchemes.flatMap((scheme) =>
      inScheme(scheme, [...tokens[scheme], ...hiding(scheme), ...toggles(scheme)]),
    ),
    ...schemeHidingRules,
  ].join("\n");
}
