import { createMediaQuery } from "@osechi/primitives";
import type { Accessor } from "solid-js";
import { type Breakpoint, breakpointWidths, isBreakpoint } from "#/src/style-prop-table.ts";

export type BelowWidth = Breakpoint | (string & {}) | number;

function widthOf(below: BelowWidth): string {
  if (typeof below === "number") return `${below / 16}em`;
  return isBreakpoint(below) ? breakpointWidths[below] : below;
}

export function createBelowWidth(below: Accessor<BelowWidth | undefined>): Accessor<boolean> {
  const reached = createMediaQuery(() => {
    const width = below();
    return width === undefined ? "all" : `(min-width: ${widthOf(width)})`;
  }, true);
  return () => !reached();
}
