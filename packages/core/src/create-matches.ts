import { createMediaQuery } from "@osechi/primitives";
import { type Accessor, createMemo, mapArray } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import {
  type Breakpoint,
  breakpointWidths,
  isBreakpoint,
  pixelsPerRem,
} from "#/src/style-prop-table.ts";

type Width = number | `${number}${"px" | "em" | "rem"}`;

/** @public */
export type MatchesValues<T> = {
  /** The value below the narrowest breakpoint listed, and on the server. */
  readonly base?: T;
} & { readonly [Name in Breakpoint]?: T } & { readonly [Own in Width]: T | undefined };

function emOf(key: string): number {
  const width = isBreakpoint(key) ? breakpointWidths[key] : key;
  return Number.parseFloat(width) / (width.endsWith("em") ? 1 : pixelsPerRem);
}

function breakpointsIn(values: object): readonly string[] {
  return Object.keys(values)
    .filter((key) => !Number.isNaN(emOf(key)))
    .toSorted((left, right) => emOf(left) - emOf(right));
}

/**
 * The value listed for the widest breakpoint that the viewport has reached: `base` below the
 * narrowest one listed, and `undefined` there without a `base`. It follows the viewport, and
 * `values` when that is an accessor. The breakpoints are the library's, the ones the style props
 * use, and any width of your own: `1200` or `"1200px"`, `"50em"` or `"50rem"`. A width in pixels
 * counts at a text size of 16 pixels, so every breakpoint moves with the text size that a reader
 * sets in the browser. Where two are the same width, the later key wins, and JavaScript puts a
 * whole number before every other key.
 *
 * A breakpoint listed with `undefined` gives `undefined`, where a style prop skips it. So the value
 * is typed without `undefined` only when there is a `base` and no value listed may be `undefined`.
 * A type argument given by hand adds `undefined` even then. To keep a narrow type, write the values
 * `as const` or give the result a type, as in `const size: Accessor<Size> = createMatches(…)`.
 *
 * The server knows no width, so it gives `base`, and the page gives it too until it has hydrated.
 *
 * ```tsx
 * const columns = createMatches({ base: 1, sm: 2, lg: 4, 1600: 6 });
 * <For each={rowsOf(items, columns())}>
 * ```
 * @public
 */
export function createMatches<T, Name extends Breakpoint | Width | "base">(
  values: MaybeAccessor<Readonly<Record<Name | "base", T>>>,
): Accessor<T>;
/** @public */
export function createMatches<T>(values: MaybeAccessor<MatchesValues<T>>): Accessor<T | undefined>;
/** @public */
export function createMatches<T, Name extends Breakpoint | Width | "base">(
  values: MaybeAccessor<Readonly<Partial<Record<Name, T>>>>,
): Accessor<T | undefined>;
export function createMatches<T>(values: MaybeAccessor<MatchesValues<T>>): Accessor<T | undefined> {
  const followed = mapArray(
    () => breakpointsIn(access(values)),
    (key) => {
      const query = `(min-width: ${emOf(key)}em)`;
      return { key, query, matches: createMediaQuery(query) };
    },
  );
  const widest = createMemo(() => {
    const listed = followed();
    if (listed.filter(({ matches }) => matches()).length === 0) return "base";
    return listed.findLast(({ query }) => window.matchMedia(query).matches)?.key ?? "base";
  });
  return createMemo(() => Reflect.get(access(values), widest()));
}
