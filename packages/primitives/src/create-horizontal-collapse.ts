import { createCollapseAxis } from "#/src/internal-collapse.ts";
import type { CollapseOptions, CollapseReturn } from "#/src/types.ts";

/**
 * Drives a horizontal width collapse transition for a panel element, returning its transition
 * state accessor and a `getCollapseProps` helper.
 *
 * It measures the content while the panel is 0 wide, so give the content a width of its own.
 * Content whose width follows the panel, such as `width: 100%`, measures 0 and opens at once.
 *
 * ```tsx
 * const collapse = createHorizontalCollapse({ expanded: () => opened() });
 * return (
 *   <div {...collapse.getCollapseProps()}>
 *     <div style={{ width: "240px" }}>{props.children}</div>
 *   </div>
 * );
 * ```
 */
export function createHorizontalCollapse(options: CollapseOptions): CollapseReturn {
  return createCollapseAxis("width", options);
}
