import { createCollapseAxis } from "#/src/internal-collapse.ts";
import type { CollapseOptions, CollapseReturn } from "#/src/types.ts";

/**
 * Drives a horizontal width collapse transition for a panel element, returning its transition
 * state accessor and a `getCollapseProps` helper.
 *
 * ```tsx
 * const collapse = createHorizontalCollapse({ expanded: () => opened() });
 * return <div {...collapse.getCollapseProps()}>{props.children}</div>;
 * ```
 */
export function createHorizontalCollapse(options: CollapseOptions): CollapseReturn {
  return createCollapseAxis("width", options);
}
