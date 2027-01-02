import { appShellShape } from "#/src/app-shell-shape.stylex.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { ownWidthOf, pixelsOf, type QueryWidth } from "#/src/query-width.ts";
import type { QueriedWidths } from "#/src/query-container.ts";
import type { ResponsiveKey } from "#/src/style-prop-table.ts";
import type { StyleProp } from "#/src/style-props.ts";
import { breakpointsOf } from "#/src/theme-breakpoints.ts";

/** A number of pixels, written in `rem`, or any CSS length. */
export type AppShellSize = number | (string & {});

export type AppShellBar = {
  /** One height, or one for each breakpoint. */
  height: StyleProp<AppShellSize>;
  /** Moves the bar out of the page. In the `fixed` mode the content takes its room. */
  collapsed?: boolean;
  /** Keeps room for the bar, `true` unless given. `false` lets the content go under it. In the `static` mode the bar always has its room. */
  offset?: boolean;
};

export type AppShellSide = {
  /** One width, or one for each breakpoint. It applies from `breakpoint` up. */
  width: StyleProp<AppShellSize>;
  /** Where the section goes beside the content. Below it, the section covers the page's full width. A breakpoint, a number of pixels or a width such as `"40em"`. */
  breakpoint: Exclude<ResponsiveKey, "base"> | QueryWidth | number;
  /** Moves the section out of the page: `desktop` from `breakpoint` up, `mobile` below it. */
  collapsed?: { desktop?: boolean; mobile?: boolean };
};

export type AppShellPlacing = {
  readonly mode: "fixed" | "static";
  readonly layout: "default" | "alt";
};

type Placed = Readonly<Record<string, string | number | null | undefined>>;

type SidePlaces = {
  readonly width: Placed;
  readonly offset: Placed;
  readonly transform: Placed;
  readonly visibility: Placed;
  readonly handle: Placed;
  readonly position?: Placed;
  readonly display?: Placed;
  readonly height?: Placed;
  readonly layer?: Placed;
};

type Sized = StyleProp<AppShellSize>;

function keysIn(value: Sized): string[] {
  return typeof value === "object" && value !== null ? Object.keys(value) : [];
}

function keyOf(breakpoint: AppShellSide["breakpoint"]): string {
  return typeof breakpoint === "number" ? `${breakpoint}px` : breakpoint;
}

function widthsIn(theme: OsechiTheme): (key: string) => string | undefined {
  const named = new Map(breakpointsOf(theme).widths);
  return (key) => named.get(key) ?? ownWidthOf(key);
}

export function widthsUsed(
  theme: OsechiTheme,
  sizes: readonly Sized[],
  sides: readonly (AppShellSide | undefined)[],
): QueriedWidths | undefined {
  const widthAt = widthsIn(theme);
  const keys = [
    ...sizes.flatMap(keysIn),
    ...sides.flatMap((side) =>
      side === undefined ? [] : [keyOf(side.breakpoint), ...keysIn(side.width)],
    ),
  ];
  const widths = [...new Set(keys)].flatMap((key): [string, string][] => {
    const width = widthAt(key);
    return width === undefined ? [] : [[key, width]];
  });
  return widths.every(([key]) => ownWidthOf(key) === undefined)
    ? undefined
    : { query: "media", widths };
}

function fromBreakpoint(side: AppShellSide, theme: OsechiTheme): Placed {
  const { width } = side;
  if (typeof width !== "object" || width === null) return { [keyOf(side.breakpoint)]: width };
  const widthAt = widthsIn(theme);
  const startOf = (key: string) => pixelsOf(key === "base" ? "0px" : (widthAt(key) ?? "0px"));
  const start = startOf(keyOf(side.breakpoint));
  const byStart = Object.entries(width)
    .filter(([, size]) => size !== undefined && size !== null)
    .toSorted(([before], [after]) => startOf(before) - startOf(after));
  const atStart = byStart.findLast(([key]) => startOf(key) <= start);
  return {
    ...Object.fromEntries(byStart.filter(([key]) => startOf(key) > start)),
    [keyOf(side.breakpoint)]: atStart?.[1] ?? "auto",
  };
}

export function placesOf(
  side: AppShellSide,
  away: string,
  { mode, layout }: AppShellPlacing,
  theme: OsechiTheme,
): SidePlaces {
  const from = keyOf(side.breakpoint);
  const { desktop = false, mobile = false } = side.collapsed ?? {};
  const wide = fromBreakpoint(side, theme);
  const byState = (shown: string, hidden: string) => ({
    base: mobile ? hidden : shown,
    [from]: desktop ? hidden : shown,
  });
  const inFlow = {
    position: { base: "fixed", [from]: "sticky" },
    display: { [from]: desktop ? "none" : "flex" },
    height: {
      base: layout === "alt" ? "100dvh" : appShellShape.betweenBars,
      [from]: "100%",
    },
    layer: {
      base: appShellShape.overTheBarsInPage,
      [from]: layout === "alt" ? appShellShape.overTheBarsInPage : appShellShape.underTheBarsInPage,
    },
  };
  const room =
    mode === "fixed"
      ? Object.fromEntries(
          Object.entries(wide).map(([key, size]) => [key, size === "auto" ? 0 : size]),
        )
      : wide;
  return {
    width: { base: "100%", ...wide },
    offset: { base: 0, ...(desktop ? { [from]: 0 } : room) },
    transform: byState("none", away),
    visibility: byState("inherit", "hidden"),
    handle: { base: "none", [from]: desktop ? "none" : "block" },
    ...(mode === "static" ? inFlow : {}),
  };
}
