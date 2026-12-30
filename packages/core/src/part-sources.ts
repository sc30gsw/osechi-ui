import type { JSX } from "@solidjs/web";
import { type CarriedStyling, carriedAs, wrappedThemeOf } from "#/src/carried-styling.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { type ThemeEntry, themeEntryOf } from "#/src/theme-entry.ts";
import { type Interaction, withInteractionClasses } from "#/src/interaction-classes.ts";
import { type StaticClasses, staticClassesOf } from "#/src/static-classes.ts";
import { classOf, inOrder, partsOf, type ReadContext, stylesOf, varsOf } from "#/src/styles-api.ts";

export type CompiledPart = Readonly<Record<string, unknown>>;

type Given = Pick<ThemeEntry, "classes" | "styles" | "vars">;

export type PartStyling = {
  readonly component: string;
  readonly compiled: Readonly<Record<string, CompiledPart>>;
  readonly props: Given & { readonly unstyled?: boolean };
  readonly theme: () => OsechiTheme;
  readonly context: ReadContext;
  readonly carried: () => CarriedStyling | undefined;
  readonly staticClasses: () => StaticClasses;
  readonly ring: Interaction["ring"];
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

function givenClass({ styling, props, part, theme }: Source, context: ReadContext): JSX.ClassValue {
  return classOf(partsOf(styling().classes, theme(), props, context)[part]);
}

function givenStyle(
  { styling, props, part, theme }: Source,
  context: ReadContext,
): JSX.CSSProperties {
  const { styles, vars } = styling();
  return {
    ...stylesOf(partsOf(styles, theme(), props, context)[part]),
    ...varsOf(vars, theme(), props, context)[part],
  };
}

function wrappedThemeSources(
  from: object,
  part: string,
  theme: () => OsechiTheme,
): readonly Source[] {
  const wrapped = wrappedThemeOf(from);
  return wrapped === undefined ? [] : [givenSource(wrapped, part, theme)];
}

function themeSourcesOf(
  { component, props, theme, carried }: PartStyling,
  name: string,
): readonly Source[] {
  const as = carriedAs(carried(), name);
  const own = [
    themeSource(component, name, props, theme),
    ...wrappedThemeSources(props, name, theme),
  ];
  return as === undefined
    ? own
    : [
        themeSource(as.component, as.as, as.from, as.theme),
        ...wrappedThemeSources(as.from, as.as, as.theme),
        ...own,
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
  const styles = partsOf(given.styles, theme, given);
  const vars = varsOf(given.vars, theme, given);
  return Object.fromEntries(
    [...new Set([...Object.keys(styles), ...Object.keys(vars)])].map((part) => [
      part,
      { ...stylesOf(styles[part]), ...vars[part] },
    ]),
  );
}

function sourceClasses(styling: PartStyling, name: string): JSX.ClassValue {
  return sourcesOf(styling, name).map((source) => givenClass(source, styling.context));
}

export function themeClasses(styling: PartStyling, name: string): JSX.ClassValue {
  return themeSourcesOf(styling, name).map((source) => givenClass(source, styling.context));
}

export function consumerClasses(styling: PartStyling, name: string): JSX.ClassValue {
  return givenSourcesOf(styling, name).map((source) => givenClass(source, styling.context));
}

export function themeStyle(styling: PartStyling, name: string): JSX.CSSProperties {
  return inOrder(
    themeSourcesOf(styling, name).map((source) => givenStyle(source, styling.context)),
  );
}

export function consumerStyle(styling: PartStyling, name: string): JSX.CSSProperties {
  return inOrder(
    givenSourcesOf(styling, name).map((source) => givenStyle(source, styling.context)),
  );
}

export function isUnstyled(
  props: { readonly unstyled?: boolean },
  carrier: CarriedStyling | undefined,
): boolean | undefined {
  return props.unstyled || (carrier?.passesUnstyled && carrier.from.unstyled);
}

export function staticPartClasses(
  { component, carried, staticClasses }: PartStyling,
  name: string,
): JSX.ClassValue {
  const as = carriedAs(carried(), name);
  return staticClassesOf(staticClasses(), [
    [component, name],
    ...(as === undefined ? [] : [[as.component, as.as] as const]),
  ]);
}

export function libraryClass(
  { compiled, props, theme, carried, ring }: PartStyling,
  name: string,
  isPressable?: Interaction["isPressable"],
): JSX.ClassValue {
  if (isUnstyled(props, carried()) || !Object.hasOwn(compiled, name)) return undefined;
  const { look, classes } = withInteractionClasses(compiled[name], theme(), {
    isPressable,
    ring,
  });
  return [compiledClass(look), ...classes];
}

export function partClass(
  styling: PartStyling,
  name: string,
  isPressable?: Interaction["isPressable"],
): JSX.ClassValue {
  return [
    libraryClass(styling, name, isPressable),
    staticPartClasses(styling, name),
    sourceClasses(styling, name),
  ];
}

export function partStyle(styling: PartStyling, name: string): JSX.CSSProperties {
  return inOrder(sourcesOf(styling, name).map((source) => givenStyle(source, styling.context)));
}
