import { createMediaQuery } from "@osechi/primitives";
import type { Accessor } from "solid-js";
import { type Breakpoint, type BreakpointSet, pixelsPerRem } from "#/src/style-prop-table.ts";
import { breakpointsOf } from "#/src/theme-breakpoints.ts";
import { useTheme } from "#/src/theme-context.ts";

export type BelowWidth = Breakpoint | (string & {}) | number;

function widthOf(below: BelowWidth, { widths }: BreakpointSet): string {
  if (typeof below === "number") return `${below / pixelsPerRem}em`;
  return widths.find(([name]) => name === below)?.[1] ?? below;
}

export function createBelowWidth(below: Accessor<BelowWidth | undefined>): Accessor<boolean> {
  const theme = useTheme();
  const reached = createMediaQuery(() => {
    const width = below();
    return width === undefined ? "all" : `(min-width: ${widthOf(width, breakpointsOf(theme()))})`;
  }, true);
  return () => !reached();
}
