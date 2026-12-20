import type { JSX } from "@solidjs/web";
import { type CarriedStyling, carriedAs } from "#/src/carried-styling.ts";
import { type OsechiTheme, type ThemeEntry, themeEntryOf } from "#/src/create-theme.ts";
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

function sourcesOf(
  { component, props, theme, carried }: PartStyling,
  name: string,
): readonly Source[] {
  const as = carriedAs(carried(), name);
  return [
    ...(as === undefined
      ? []
      : [
          themeSource(as.component, as.as, as.from, as.theme),
          givenSource(as.from, as.as, as.theme),
        ]),
    themeSource(component, name, props, theme),
    givenSource(props, name, theme),
  ];
}

export function givenPartStyles(
  given: Given,
  theme: OsechiTheme,
): Readonly<Record<string, JSX.CSSProperties>> {
  return stylesOfParts(given, given, theme);
}

export function sourceClasses(styling: PartStyling, name: string): JSX.ClassValue {
  return sourcesOf(styling, name).map(givenClass);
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
