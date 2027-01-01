import type { Focusable } from "#/src/internal-focus.ts";
import { tabStops } from "#/src/internal-tabbable.ts";

const linkWithoutAPlaceToGo = "a:not([href], [tabindex], [contenteditable])";

/** Each option is read at the call. */
export type TabStopsOptions = {
  /** The element that has the focus. It stays in the list, and the other radios of its group do not. */
  from?: Element;
  /** The order of Shift+Tab, which may stop at another radio of a group. Default `false`. */
  backwards?: boolean;
};

/**
 * The elements inside `container` that Tab stops at, in the order it reaches them: a positive
 * `tabindex` first, one radio of each group, and the stops of an open shadow root. It
 * reads the page as it is, so call it in an event handler or an effect.
 *
 * ```ts
 * const [first] = tabStopsIn(dialog);
 * first?.focus();
 * ```
 */
export function tabStopsIn(
  container: Element,
  options: TabStopsOptions = {},
): readonly Focusable[] {
  return tabStops(container, options.backwards ?? false, options.from).filter(
    (stop) => !stop.matches(linkWithoutAPlaceToGo),
  );
}
