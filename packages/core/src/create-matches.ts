import { type BrowserValue, createMediaQuery, type MaybeAccessor } from "@osechi/primitives";
import { type Accessor, createMemo } from "solid-js";
import { access } from "#/src/access.ts";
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
 * The value listed for the widest breakpoint that the viewport has reached, as a style prop with
 * the same object takes it: `base` below the narrowest one listed, and `undefined` there without a
 * `base`. It follows the viewport, and `values` when that is an accessor. The breakpoints are the
 * library's, the ones the style props use.
 *
 * The server knows no width, so it gives `base`, and the page gives it too until it has hydrated.
 *
 * ```tsx
 * const columns = createMatches({ base: 1, sm: 2, lg: 4 });
 * <For each={rowsOf(items, columns())}>
 * ```
 * @public
 */
export function createMatches<T>(
  values: MaybeAccessor<MatchesValues<T> & { readonly base: T }>,
): BrowserValue<T>;
/** @public */
export function createMatches<T>(
  values: MaybeAccessor<MatchesValues<T>>,
): BrowserValue<T | undefined>;
export function createMatches<T>(
  values: MaybeAccessor<MatchesValues<T>>,
): BrowserValue<T | undefined> {
  const followed = queries.map(({ query }) => createMediaQuery(query));
  const widest = createMemo(() =>
    followed.filter((matches) => matches()).length === 0 ? undefined : widestNow(),
  );
  const value: Accessor<T | undefined> = createMemo(() => valueAt(access(values), widest()));
  return value as BrowserValue<T | undefined>;
}
