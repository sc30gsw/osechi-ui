import { createMediaQuery } from "@osechi/primitives";
import { type Accessor, createMemo } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import { type Breakpoint, breakpoints, breakpointWidths } from "#/src/style-prop-table.ts";

/** @public */
export type MatchesValues<T> = {
  /** The value below the narrowest breakpoint listed, and on the server. */
  readonly base?: T;
} & { readonly [Name in Breakpoint]?: T };

const queries = breakpoints.map((name) => ({
  name,
  query: `(min-width: ${breakpointWidths[name]})`,
}));

function widestNow(): Breakpoint | undefined {
  return queries.findLast(({ query }) => window.matchMedia(query).matches)?.name;
}

function valueAt<T>(values: MatchesValues<T>, widest: Breakpoint | undefined): T | undefined {
  const reached = widest === undefined ? [] : breakpoints.slice(0, breakpoints.indexOf(widest) + 1);
  return values[reached.findLast((name) => name in values) ?? "base"];
}

/**
 * The value listed for the widest breakpoint that the viewport has reached: `base` below the
 * narrowest one listed, and `undefined` there without a `base`. It follows the viewport, and
 * `values` when that is an accessor. The breakpoints are the library's, the ones the style props
 * use.
 *
 * A breakpoint listed with `undefined` gives `undefined`, where a style prop skips it. So the value
 * is typed without `undefined` only when there is a `base` and no value listed may be `undefined`.
 * A type argument given by hand adds `undefined` even then. To keep a narrow type, write the values
 * `as const` or give the result a type, as in `const size: Accessor<Size> = createMatches(…)`.
 *
 * The server knows no width, so it gives `base`, and the page gives it too until it has hydrated.
 *
 * ```tsx
 * const columns = createMatches({ base: 1, sm: 2, lg: 4 });
 * <For each={rowsOf(items, columns())}>
 * ```
 * @public
 */
export function createMatches<T, Name extends Breakpoint | "base">(
  values: MaybeAccessor<Readonly<Record<Name | "base", T>>>,
): Accessor<T>;
/** @public */
export function createMatches<T>(values: MaybeAccessor<MatchesValues<T>>): Accessor<T | undefined>;
export function createMatches<T>(values: MaybeAccessor<MatchesValues<T>>): Accessor<T | undefined> {
  const followed = queries.map(({ query }) => createMediaQuery(query));
  const widest = createMemo(() =>
    followed.filter((matches) => matches()).length === 0 ? undefined : widestNow(),
  );
  return createMemo(() => valueAt(access(values), widest()));
}
