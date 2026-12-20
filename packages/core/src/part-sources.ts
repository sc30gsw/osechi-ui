import type { JSX } from "@solidjs/web";
import { type CarriedStyling, carriedAs } from "#/src/carried-styling.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { type ThemeEntry, themeEntryOf } from "#/src/theme-entry.ts";
import { stableClass } from "#/src/stable-class.ts";
import { classesOf, inOrder, partsOf, stylesOf, varsOf } from "#/src/styles-api.ts";

export type CompiledPart = Readonly<Record<string, unknown>>;

type Given = Pick<ThemeEntry, "classes" | "styles" | "vars">;

export type PartStyling = {
  readonly component: string;
  readonly compiled: Readonly<Record<string, CompiledPart>>;
  readonly props: Given & { readonly unstyled?: boolean };
  readonly theme: () => OsechiTheme;
  readonly carried: () => CarriedStyling | undefined;
};

type Source = {
  readonly styling: () => Given;
  readonly props: object;
  readonly part: string;
  readonly theme: () => OsechiTheme;
};

export const wrappedThemeClasses = "wrappedThemeClasses";
export const wrappedThemeStyles = "wrappedThemeStyles";

function compiledClass(style: CompiledPart): string {
  return Object.entries(style)
    .filter(([key, value]) => key !== "$$css" && typeof value === "string")
    .map(([, value]) => value)
    .join(" ");
}

function themeSource(
  component: string,
  part: string,
  props: object,
  theme: () => OsechiTheme,
): Source {
  return { styling: () => themeEntryOf(theme(), component), props, part, theme };
}

function givenSource(given: Given, part: string, theme: () => OsechiTheme): Source {
  return { styling: () => given, props: given, part, theme };
}

function givenClass({ styling, props, part, theme }: Source): JSX.ClassValue {
  return classesOf(styling().classes, theme(), props)[part];
}

function givenStyle({ styling, props, part, theme }: Source): JSX.CSSProperties {
  const given = styling();
  return {
    ...stylesOf(partsOf(given.styles, theme(), props)[part]),
    ...varsOf(given.vars, theme(), props)[part],
  };
}

function wrappedOf(given: object): Given | undefined {
  const classes = Reflect.get(given, wrappedThemeClasses);
  const styles = Reflect.get(given, wrappedThemeStyles);
  return classes === undefined && styles === undefined ? undefined : { classes, styles };
}

function wrappedThemeSource(
  given: object,
  part: string,
  theme: () => OsechiTheme,
): Source | undefined {
  const wrapped = wrappedOf(given);
  return wrapped === undefined ? undefined : givenSource(wrapped, part, theme);
}

function themeSourcesOf(
  { component, props, theme, carried }: PartStyling,
  name: string,
): readonly Source[] {
  const as = carriedAs(carried(), name);
  const wrapped =
    as === undefined
      ? wrappedThemeSource(props, name, theme)
      : wrappedThemeSource(as.from, as.as, as.theme);
  const own = themeSource(component, name, props, theme);
  return as === undefined
    ? [own, ...(wrapped === undefined ? [] : [wrapped])]
    : [
        themeSource(as.component, as.as, as.from, as.theme),
        ...(wrapped === undefined ? [] : [wrapped]),
        own,
      ];
}

function givenSourcesOf({ props, theme, carried }: PartStyling, name: string): readonly Source[] {
  const as = carriedAs(carried(), name);
  return [
    ...(as === undefined ? [] : [givenSource(as.from, as.as, as.theme)]),
    givenSource(props, name, theme),
  ];
}

function sourcesOf(styling: PartStyling, name: string): readonly Source[] {
  return [...themeSourcesOf(styling, name), ...givenSourcesOf(styling, name)];
}

export function givenPartStyle(
  given: Given,
  part: string,
  theme: () => OsechiTheme,
): JSX.CSSProperties {
  return givenStyle(givenSource(given, part, theme));
}

function sourceClasses(styling: PartStyling, name: string): JSX.ClassValue {
  return sourcesOf(styling, name).map(givenClass);
}

export function themeClasses(styling: PartStyling, name: string): JSX.ClassValue {
  return themeSourcesOf(styling, name).map(givenClass);
}

export function consumerClasses(styling: PartStyling, name: string): JSX.ClassValue {
  return givenSourcesOf(styling, name).map(givenClass);
}

export function themeStyle(styling: PartStyling, name: string): JSX.CSSProperties {
  return inOrder(themeSourcesOf(styling, name).map(givenStyle));
}

export function consumerStyle(styling: PartStyling, name: string): JSX.CSSProperties {
  return inOrder(givenSourcesOf(styling, name).map(givenStyle));
}

export function partClass(styling: PartStyling, name: string): JSX.ClassValue {
  const { component, compiled, props, carried } = styling;
  const as = carriedAs(carried(), name);
  return [
    props.unstyled || (as !== undefined && as.passesUnstyled && as.from.unstyled)
      ? undefined
      : compiledClass(compiled[name]),
    stableClass(component, name),
    as === undefined ? undefined : stableClass(as.component, as.as),
    sourceClasses(styling, name),
  ];
}

export function partStyle(styling: PartStyling, name: string): JSX.CSSProperties {
  return inOrder(sourcesOf(styling, name).map(givenStyle));
}
