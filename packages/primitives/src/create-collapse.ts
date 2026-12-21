import { createCollapseAxis } from "#/src/internal-collapse.ts";
import type { CollapseOptions, CollapseReturn } from "#/src/types.ts";

/**
 * Drives a vertical height collapse transition for a panel element, returning its transition state
 * accessor and a `getCollapseProps` helper.
 *
 * ```tsx
 * const collapse = createCollapse({ expanded: () => opened() });
 * return <div {...collapse.getCollapseProps()}>{props.children}</div>;
 * ```
 */
export function createCollapse(options: CollapseOptions): CollapseReturn {
  return createCollapseAxis("height", options);
}
