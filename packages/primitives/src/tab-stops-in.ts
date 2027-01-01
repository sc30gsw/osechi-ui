import { tabStops } from "#/src/internal-tabbable.ts";

/** Each option is read at the call. */
export type TabStopsOptions = {
  /** The element that has the focus. A radio stays in the list, and the others of its group do not. An element that is no stop of Tab is not in the list. */
  from?: Element;
  /** The order of Shift+Tab, which may stop at another radio of a group. Default `false`. */
  backwards?: boolean;
};

/**
 * The elements inside `container` that Tab stops at, in the order it reaches them: a positive
 * `tabindex` first, one radio of each group, and the stops of an open shadow root. It
 * reads the page as it is, so call it in an event handler or an effect. `container` itself is not
 * in the list.
 *
 * ```ts
 * const [first] = tabStopsIn(dialog);
 * first?.focus();
 * ```
 */
export function tabStopsIn(
  container: Element,
  options: TabStopsOptions = {},
): readonly (HTMLElement | SVGElement)[] {
  return tabStops(container, options.backwards ?? false, options.from);
}
