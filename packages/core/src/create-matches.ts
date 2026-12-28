import { createMediaQuery } from "@osechi/primitives";
import { type Accessor, createMemo } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import { baseKey, type Breakpoint, type BreakpointSet } from "#/src/style-prop-table.ts";
import { breakpointsOf } from "#/src/theme-breakpoints.ts";
import { useTheme } from "#/src/theme-context.ts";

/** @public */
export type MatchesValues<T> = {
  /** The value below the narrowest breakpoint listed, and on the server. */
  readonly base?: T;
} & { readonly [Name in Breakpoint]?: T };

function minWidth(width: string): string {
  return `(min-width: ${width})`;
}

function valueAt<T>(values: Readonly<Record<string, T>>, reached: readonly string[]) {
  return values[reached.findLast((name) => name in values) ?? baseKey];
}

/**
 * The value listed for the widest breakpoint that the viewport has reached: `base` below the
 * narrowest one listed, and `undefined` there without a `base`. It follows the viewport, and
 * `values` when that is an accessor. The breakpoints are the theme's, the ones the style props
 * use, so call it below the provider.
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
  const theme = useTheme();
  const breakpoints = createMemo<BreakpointSet>((before) => {
    const now = breakpointsOf(theme());
    return before !== undefined && before.id === now.id ? before : now;
  });
  const reached = createMemo(() => {
    const { widths } = breakpoints();
    const followed = widths.map(([, width]) => createMediaQuery(minWidth(width)));
    return createMemo(() =>
      followed.filter((matches) => matches()).length === 0
        ? []
        : widths
            .filter(([, width]) => window.matchMedia(minWidth(width)).matches)
            .map(([name]) => name),
    );
  });
  return createMemo(() => valueAt(access(values), reached()()));
}
