import { isRecord } from "#/src/box-mod.ts";
import type { WrittenColorScheme } from "#/src/color-scheme-states.ts";
import { perScheme } from "#/src/color-table.ts";
import { isWritableValue } from "#/src/css-syntax.ts";
import { tokenDefaults } from "#/src/token-defaults.ts";

/**
 * The backgrounds of one colour scheme.
 *
 * @public
 */
export type OsechiSurfaces = {
  /** The page, and what blends with it: `--osechi-color-body`. The app paints its page with it. */
  page?: string | null;
  /** What rises over the page: `Paper`, `Card`, `Accordion`, `Table`, `Modal`, a dropdown, and their colours under the pointer. */
  panel?: string | null;
  /** The mark of the selected tab in a `pills` or `contained` `Tabs`. */
  panel2?: string | null;
  /** What holds a raised part, as the list of a `pills` or `contained` `Tabs`, a `filled` `Fieldset`, and the stripes of `Table` and `DataGrid`. */
  sunken?: string | null;
  /** `Code`, `Pill`, and the code in a `Typography`. */
  muted?: string | null;
  /** The fields, `Checkbox`, `Radio` and `Dropzone`. A `filled` field stays grey. Without it a field has the colour of the `panel`, a shade off it in a `Paper`, a `Popover`, a `Modal`, a `Drawer` or a `Fieldset`, a `Checkbox` is grey in a `Fieldset`, a `Checkbox.Card` or a `Radio.Card`, and a `Radio` has the colour of the `page`. */
  input?: string | null;
};

type SurfaceName = keyof OsechiSurfaces;

type Written = readonly [
  token: `--osechi-${string}`,
  value: (given: string, scheme: WrittenColorScheme) => string,
];

const same = (given: string) => given;

const darker = (share: number) => (given: string) =>
  `color-mix(in oklab, ${given} ${share}%, var(--osechi-color-text))`;

const thinLine = "color-mix(in oklab, var(--osechi-color-text) 14%, transparent)";

const written: Readonly<Record<SurfaceName, readonly Written[]>> = {
  page: [["--osechi-color-body", same]],
  panel: [
    ["--osechi-color-surface", same],
    ["--osechi-color-overlay", same],
    ["--osechi-color-surface-secondary", darker(94)],
    ["--osechi-color-surface-tertiary", darker(92)],
    [
      "--osechi-color-field-hover",
      (given) => `color-mix(in oklab, ${given} 90%, var(--osechi-color-default) 2%)`,
    ],
    ["--osechi-color-field-on-surface", darker(95.5)],
    ["--osechi-color-field-on-surface-hover", darker(93)],
    [
      "--osechi-color-field-on-grey",
      (given, scheme) => (scheme === "light" ? given : darker(95.5)(given)),
    ],
    [
      "--osechi-color-field-on-grey-hover",
      (given, scheme) => darker(scheme === "light" ? 95 : 93)(given),
    ],
    ["--osechi-color-field-edge", (given, scheme) => (scheme === "light" ? given : thinLine)],
  ],
  panel2: [["--osechi-color-segment", same]],
  sunken: [["--osechi-color-fill", same]],
  muted: [["--osechi-color-surface-muted", same]],
  input: [
    ["--osechi-color-surface-input", same],
    ["--osechi-color-surface-input-hover", darker(94)],
    ["--osechi-color-surface-input-active", darker(92)],
    ["--osechi-color-surface-input-edge", () => thinLine],
    ["--osechi-surface-input-shadow", () => `0 0 0 0.0625rem ${thinLine}`],
  ],
};

export const unsetSurfaces: readonly string[] = [...written.muted, ...written.input].map(
  ([token]) => `${token}:initial;`,
);

const unset = "var(--osechi-none)";

function defaultOf(token: string): string {
  const declared = tokenDefaults.perScheme.find((each) => each.startsWith(`${token}:`));
  return declared?.slice(token.length + 1, -1) ?? unset;
}

/**
 * The backgrounds of each colour scheme, as a theme's `surfaces` takes them.
 *
 * @public
 */
export type OsechiThemeSurfaces = {
  readonly light?: OsechiSurfaces | null;
  readonly dark?: OsechiSurfaces | null;
};

export function mergedSurfaces(outer: unknown, inner: unknown) {
  const of = (surfaces: unknown, scheme: WrittenColorScheme): OsechiSurfaces => {
    const given = isRecord(surfaces) ? surfaces[scheme] : undefined;
    return Object.fromEntries(
      isRecord(given) ? Object.entries(given).filter(([, value]) => isWritableValue(value)) : [],
    );
  };
  return {
    light: { ...of(outer, "light"), ...of(inner, "light") },
    dark: { ...of(outer, "dark"), ...of(inner, "dark") },
  };
}

export function surfaceDeclarationsOf(
  own: unknown,
  merged: OsechiThemeSurfaces | null | undefined,
) {
  const given = mergedSurfaces(undefined, own);
  const { light, dark } = mergedSurfaces(undefined, merged);
  return (Object.keys(written) as SurfaceName[])
    .filter((name) => given.light[name] !== undefined || given.dark[name] !== undefined)
    .flatMap((name) =>
      written[name].map(([token, valueOf]) => {
        const valueIn = (scheme: WrittenColorScheme, value: unknown) =>
          typeof value === "string" ? valueOf(value, scheme) : defaultOf(token);
        return `${token}:${perScheme(valueIn("light", light[name]), valueIn("dark", dark[name]))};`;
      }),
    );
}
