import { createMediaQuery } from "@osechi/primitives";
import { type Accessor, createMemo, mapArray } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import { ownWidthOf, pixelsOf } from "#/src/query-width.ts";
import { type Breakpoint, type BreakpointSet, pixelsPerRem } from "#/src/style-prop-table.ts";
import { breakpointsOf } from "#/src/theme-breakpoints.ts";
import { useTheme } from "#/src/theme-context.ts";

type Width = number | `${number}${"px" | "em" | "rem"}`;

/** @public */
export type MatchesValues<T> = {
  /** The value below the narrowest breakpoint listed, and on the server. */
  readonly base?: T;
} & { readonly [Name in Breakpoint]?: T } & { readonly [Own in Width]: T | undefined };

const askedOnce = new Map<string, MediaQueryList>();

function isReachedNow(query: string): boolean {
  const list = askedOnce.get(query) ?? window.matchMedia(query);
  askedOnce.set(query, list);
  return list.matches;
}

function minWidthOf(key: string, { widths }: BreakpointSet): string | undefined {
  const named = widths.find(([name]) => name === key)?.[1];
  const own = ownWidthOf(key);
  return named ?? (own === undefined ? undefined : `${pixelsOf(own) / pixelsPerRem}em`);
}

/**
 * The value listed for the widest breakpoint that the viewport has reached: `base` below the
 * narrowest one listed, and `undefined` there without a `base`. It follows the viewport, and
 * `values` when that is an accessor. The breakpoints are the theme's, the ones the style props
 * use, so call it below the provider, and any width of your own: `1200` or `"1200px"`, `"50em"` or
 * `"50rem"`. A width of your own in pixels counts at a text size of 16 pixels, so it moves with the
 * text size that a reader sets in the browser, as every breakpoint does but one that the theme
 * gives in pixels. Where two are the same width, the later key wins, and JavaScript puts a whole
 * number before every other key.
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
  values: MaybeAccessor<{ readonly [Key in Name]?: T }>,
): Accessor<T | undefined>;
export function createMatches<T>(values: MaybeAccessor<MatchesValues<T>>): Accessor<T | undefined> {
  const theme = useTheme();
  const widthOf = (key: string) => minWidthOf(key, breakpointsOf(theme()));
  const followed = mapArray(
    () =>
      Object.keys(access(values))
        .flatMap((key) => {
          const width = widthOf(key);
          return width === undefined ? [] : [{ key, pixels: pixelsOf(width) }];
        })
        .toSorted((left, right) => left.pixels - right.pixels)
        .map(({ key }) => key),
    (key) => {
      const query = () => `(min-width: ${widthOf(key) ?? "0px"})`;
      return { key, query, matches: createMediaQuery(query) };
    },
  );
  const widest = createMemo(() => {
    const listed = followed();
    if (listed.filter(({ matches }) => matches()).length === 0) return "base";
    return listed.findLast(({ query }) => isReachedNow(query()))?.key ?? "base";
  });
  return createMemo(() => Reflect.get(access(values), widest()));
}
