import type { JSX } from "@solidjs/web";
import { type CarriedStyling, carriedAs, wrappedThemeOf } from "#/src/carried-styling.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { type ThemeEntry, themeEntryOf } from "#/src/theme-entry.ts";
import { type Interaction, withInteractionClasses } from "#/src/interaction-classes.ts";
import { type StaticClasses, staticClassesOf } from "#/src/static-classes.ts";
import { classesOf, inOrder, partsOf, stylesOf, varsOf } from "#/src/styles-api.ts";

export type CompiledPart = Readonly<Record<string, unknown>>;

type Given = Pick<ThemeEntry, "classes" | "styles" | "vars">;

export type PartStyling = {
  readonly component: string;
  readonly compiled: Readonly<Record<string, CompiledPart>>;
  readonly props: Given & { readonly unstyled?: boolean };
  readonly theme: () => OsechiTheme;
  readonly carried: () => CarriedStyling | undefined;
  readonly staticClasses: () => StaticClasses;
  readonly keepsRing: boolean | undefined;
};

type Source = {
  readonly styling: () => Given;
  readonly props: object;
  readonly part: string;
  readonly theme: () => OsechiTheme;
};

export function compiledClass(style: CompiledPart): string {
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

function stylesOfParts(
  given: Given,
  props: object,
  theme: OsechiTheme,
): Readonly<Record<string, JSX.CSSProperties>> {
  const styles = partsOf(given.styles, theme, props);
  const vars = varsOf(given.vars, theme, props);
  return Object.fromEntries(
    [...new Set([...Object.keys(styles), ...Object.keys(vars)])].map((part) => [
      part,
      { ...stylesOf(styles[part]), ...vars[part] },
    ]),
  );
}

function givenStyle({ styling, props, part, theme }: Source): JSX.CSSProperties {
  return stylesOfParts(styling(), props, theme())[part] ?? {};
}

function wrappedThemeSource(
  given: object,
  part: string,
  theme: () => OsechiTheme,
): Source | undefined {
  const wrapped = wrappedThemeOf(given);
  return wrapped === undefined ? undefined : givenSource(wrapped, part, theme);
}

function themeSourcesOf(
  { component, props, theme, carried }: PartStyling,
  name: string,
): readonly Source[] {
  const as = carriedAs(carried(), name);
  const wrappedFrom = as === undefined ? undefined : wrappedThemeOf(as.from);
  const wrapped =
    as === undefined
      ? wrappedThemeSource(props, name, theme)
      : wrappedFrom === undefined
        ? undefined
        : givenSource(wrappedFrom, as.as, as.theme);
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

export function givenPartStyles(
  given: Given,
  theme: OsechiTheme,
): Readonly<Record<string, JSX.CSSProperties>> {
  return stylesOfParts(given, given, theme);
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

export function isUnstyled(
  props: { readonly unstyled?: boolean },
  carrier: CarriedStyling | undefined,
): boolean | undefined {
  return props.unstyled || (carrier?.passesUnstyled && carrier.from.unstyled);
}

export function libraryClass(
  { compiled, props, theme, carried, keepsRing }: PartStyling,
  name: string,
  isPressable?: Interaction["isPressable"],
): JSX.ClassValue {
  if (isUnstyled(props, carried()) || !Object.hasOwn(compiled, name)) return undefined;
  const { look, classes } = withInteractionClasses(compiled[name], theme(), {
    isPressable,
    keepsRing,
  });
  return [compiledClass(look), ...classes];
}

export function partClass(
  styling: PartStyling,
  name: string,
  isPressable?: Interaction["isPressable"],
): JSX.ClassValue {
  const { component, carried, staticClasses } = styling;
  const as = carriedAs(carried(), name);
  return [
    libraryClass(styling, name, isPressable),
    staticClassesOf(staticClasses(), [
      [component, name],
      ...(as === undefined ? [] : [[as.component, as.as] as const]),
    ]),
    sourceClasses(styling, name),
  ];
}

export function partStyle(styling: PartStyling, name: string): JSX.CSSProperties {
  return inOrder(sourcesOf(styling, name).map(givenStyle));
}
