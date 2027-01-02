import { isRecord } from "#/src/box-mod.ts";
import { shadePairOf } from "#/src/color-table.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { isWritableValue } from "#/src/css-syntax.ts";
import type { FocusRing } from "#/src/interaction-classes.ts";
import type { OsechiDefaultTheme } from "#/src/default-theme.ts";
import { headingLevels } from "#/src/headings.ts";
import { isGiven } from "#/src/is-given.ts";
import { isScale } from "#/src/scale.ts";
import { writableBreakpointsOf } from "#/src/theme-breakpoints.ts";
import { noTheme } from "#/src/theme-context.ts";
import { isPaletteOf, primaryPaletteOf } from "#/src/theme-palettes.ts";
import { mergedSurfaces } from "#/src/theme-surfaces.ts";
import { scaleOfThemeKey, writableScalesOf } from "#/src/theme-scales.ts";

/**
 * One theme out of several, each over the ones before it. The keys of a scale, of `fontWeights`, `defaultGradient`, `colors`, `headings` and its `sizes`, each scheme of `surfaces`, `breakpoints` and `other` go one by one, and a component's entry in `components` as a whole. `undefined` adds nothing, nor does a `null` outside `other`, nor a value that the library refuses. An entry of `colors` that is no palette hides the one of its name, and a gradient's stop stays even when no theme gives its palette.
 *
 * @public
 */
export function mergeThemes(
  first: OsechiDefaultTheme,
  ...rest: readonly (OsechiTheme | undefined)[]
): OsechiDefaultTheme;
export function mergeThemes(...themes: readonly (OsechiTheme | undefined)[]): OsechiTheme;
export function mergeThemes(...themes: readonly (OsechiTheme | undefined)[]): OsechiTheme {
  const merged = themes.reduce<OsechiTheme>(mergeTheme, noTheme);
  const primaryColor = themes
    .map((theme) => theme?.primaryColor)
    .findLast((each) => isGiven(each) && namesPrimary({ ...merged, primaryColor: each }));
  return isGiven(primaryColor) ? { ...merged, primaryColor } : merged;
}

export function settled(theme: OsechiTheme): OsechiTheme {
  const { primaryShade, defaultRadius: radius, ...rest } = theme;
  const { fontFamily, headings } = theme;
  const ofTheHeadings = isWritableValue(headings?.fontFamily) ? headings.fontFamily : fontFamily;
  return {
    ...rest,
    ...writableScalesOf(theme),
    ...writableBreakpointsOf(theme),
    ...(isWritableValue(radius) || Number.isFinite(radius) ? { defaultRadius: radius } : {}),
    ...(shadePairOf(primaryShade) === undefined ? {} : { primaryShade }),
    ...(isGiven(ofTheHeadings) ? { headings: { ...headings, fontFamily: ofTheHeadings } } : {}),
  };
}

const focusRings: Readonly<Record<FocusRing, true>> = { auto: true, always: true, never: true };

const isBoolean = (value: unknown) => typeof value === "boolean";

const isString = (value: unknown) => typeof value === "string";

const isUsable = new Map<string, (value: unknown) => boolean>([
  ["scale", isScale],
  ["fontFamily", isWritableValue],
  ["fontFamilyMonospace", isWritableValue],
  ["cursorType", isWritableValue],
  ["disabledOpacity", Number.isFinite],
  ["white", isWritableValue],
  ["black", isWritableValue],
  ["luminanceThreshold", Number.isFinite],
  ["focusRing", (value) => typeof value === "string" && Object.hasOwn(focusRings, value)],
  ["fontSmoothing", isBoolean],
  ["autoContrast", isBoolean],
  ["focusClassName", isString],
  ["activeClassName", isString],
  ...[
    ...Object.keys(scaleOfThemeKey),
    "fontWeights",
    "defaultGradient",
    "headings",
    "colors",
    "components",
    "breakpoints",
    "surfaces",
    "other",
  ].map((key) => [key, isRecord] as const),
]);

const isUsableIn = new Map<string, (value: unknown, name: string) => boolean>([
  ["components", isRecord],
  ["defaultGradient", (value, name) => (name === "deg" ? Number.isFinite : isWritableValue)(value)],
  ["fontWeights", isWritableValue],
  ["headings", isWritableValue],
  ["other", (value) => value !== undefined],
]);

function writable(entries: object | undefined): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(entries ?? {}).filter(([, each]) => isWritableValue(each)),
  );
}

function headingSizesOf(outer: OsechiTheme, inner: OsechiTheme): Partial<OsechiTheme> {
  const sizes = headingLevels.flatMap((heading) => {
    const { fontSize, lineHeight, ...rest } = writable(outer.headings?.sizes?.[heading]);
    const size = writable({
      ...(isGiven(inner.fontSizes?.[heading]) ? {} : { fontSize }),
      ...(isGiven(inner.lineHeights?.[heading]) ? {} : { lineHeight }),
      ...rest,
      ...writable(inner.headings?.sizes?.[heading]),
    });
    return Object.keys(size).length === 0 ? [] : [[heading, size]];
  });
  return sizes.length === 0 ? {} : { headings: { sizes: Object.fromEntries(sizes) } };
}

export function mergeTheme(outer: OsechiTheme, given: OsechiTheme | undefined): OsechiTheme {
  if (!isRecord(given)) return outer;
  const inner = settled(given);
  const merged: OsechiTheme = { ...outer };
  const entries = Object.entries(inner).filter(([key, each]) =>
    (isUsable.get(key) ?? isGiven)(each),
  );
  for (const [key, value] of entries) {
    const before = Object.hasOwn(outer, key) ? Reflect.get(outer, key) : undefined;
    const kept = isRecord(value)
      ? Object.fromEntries(
          Object.entries(value).filter(([name, each]) =>
            (isUsableIn.get(key) ?? isGiven)(each, name),
          ),
        )
      : value;
    Reflect.defineProperty(merged, key, {
      value: isRecord(before) && isRecord(kept) ? { ...before, ...kept } : kept,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
  if (isRecord(inner.surfaces)) merged.surfaces = mergedSurfaces(outer.surfaces, inner.surfaces);
  const { sizes: _, ...headings } = merged.headings ?? {};
  const ofTheHeadings = { ...headings, ...headingSizesOf(outer, inner).headings };
  const whole =
    Object.keys(ofTheHeadings).length === 0 ? merged : { ...merged, headings: ofTheHeadings };
  return isGiven(inner.primaryColor) && !namesPrimary(whole)
    ? { ...whole, primaryColor: outer.primaryColor }
    : whole;
}

function namesPrimary(theme: OsechiTheme): boolean {
  return primaryPaletteOf(theme.primaryColor, isPaletteOf(theme)) !== undefined;
}
