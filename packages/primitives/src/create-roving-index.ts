import type { Accessor } from "solid-js";
import { access, optionIfLoaded } from "#/src/internal-access.ts";
import { createUntrackedCommand } from "#/src/internal-command.ts";
import { createControllable } from "#/src/internal-controllable.ts";
import { moveFocus } from "#/src/internal-focus.ts";
import { whenThePageShowsThis } from "#/src/internal-held-elements.ts";
import {
  firstEnabled,
  moveOf,
  type RovingDirection,
  type RovingOrientation,
  settledIndex,
  targetOf,
} from "#/src/internal-roving-decisions.ts";
import type { MaybeAccessor, ReadOnce, RefSetter } from "#/src/types.ts";

export type RovingIndexOptions = {
  /** How many items the group has. */
  total: MaybeAccessor<number>;
  /** Which arrow keys move focus in a list. Default `"horizontal"`. A grid takes all four. */
  orientation?: MaybeAccessor<RovingOrientation | undefined>;
  /** Whether an arrow key past an end of a list goes on from the other end. Default `true`. */
  loop?: MaybeAccessor<boolean | undefined>;
  /** The text direction. `"rtl"` swaps the left and right arrow keys. Default `"ltr"`. */
  dir?: MaybeAccessor<RovingDirection | undefined>;
  /** Whether a key that moves focus to an item also clicks it. Default `false`. */
  activateOnFocus?: MaybeAccessor<boolean | undefined>;
  /** How many columns a grid has. A number above `0` makes the group a grid. */
  columns?: MaybeAccessor<number | undefined>;
  /** While it reads anything but `undefined`, the index is controlled and this is its value. */
  focusedIndex?: Accessor<number | undefined>;
  /** The first index while uncontrolled. Default the first item that is not disabled. */
  initialIndex?: ReadOnce<number | undefined>;
  /** Called with the index a key, a click or `setFocusedIndex` asks for, and with a correction. */
  onFocusChange?: (index: number) => void;
  /** Whether the item at an index is disabled. What it reads is tracked. Default none is. */
  isItemDisabled?: (index: number) => boolean;
};

export type RovingItemInput = {
  /** The place of the item in the group, from `0`. */
  index: number;
  /** Called before the click moves the tab stop to the item. */
  onClick?: (event: MouseEvent) => void;
  /** Called before the key is handled. A key whose default it prevents moves nothing. */
  onKeyDown?: (event: KeyboardEvent) => void;
};

export type RovingItemProps = {
  tabindex: 0 | -1;
  ref: RefSetter<HTMLElement>;
  onClick: (event: MouseEvent) => void;
  onKeyDown: (event: KeyboardEvent) => void;
};

export type RovingIndexReturn = {
  /**
   * Returns the tab stop, ref and handlers of one item. Spread its result in JSX, as in
   * `<button {...getItemProps({ index: index() })}>`: it reads the current values, so a result kept
   * in a variable does not change.
   */
  readonly getItemProps: (input: RovingItemInput) => RovingItemProps;
  /** The index of the item that Tab reaches. */
  readonly focusedIndex: Accessor<number>;
  /** Moves the tab stop to an index, without moving focus. */
  readonly setFocusedIndex: (index: number) => void;
};

/**
 * One tab stop for a group of items, moved by the arrow keys, Home and End, as a toolbar, a listbox
 * or a grid of days needs. The item at `focusedIndex` has `tabindex="0"` and every other one
 * `tabindex="-1"`. Give the group its role and name, such as `role="toolbar"`.
 *
 * In a list the arrow keys of `orientation` go to the nearest item that way that is not disabled,
 * and Home and End to the first and the last one. With `columns` the group is a grid: the left and
 * right arrow keys stay in the row, the up and down ones in the column, Home and End go to the ends
 * of the row, with Ctrl to those of the grid, and nothing wraps. A key that moves focus prevents its
 * default and stops there. One that finds no item to go to is left to the page.
 *
 * A click moves the tab stop to its item. When `total` falls to the index or below it, the tab stop
 * goes to the last item that is not disabled, and when the item at the index is disabled, to the
 * first one that is not. An index below `0` goes to the first item that is not disabled. Focus itself
 * stays where it is, and `onFocusChange` is called with the new index. While an update waits for data
 * and the old items still show, the keys move among those, and the tab stop moves once the new ones
 * show.
 *
 * It is controlled while `focusedIndex` reads anything but `undefined`. Then a request writes
 * nothing and calls `onFocusChange`, so the consumer decides, and a disabled or missing index still
 * shows a tab stop that Tab can reach. While uncontrolled, a request for the current index calls
 * nothing.
 *
 * While `total`, `focusedIndex`, `initialIndex` or `isItemDisabled` loads for the first time,
 * `focusedIndex` and `getItemProps` wait for it, and `setFocusedIndex` throws Solid's
 * `NotReadyError` and changes nothing. A key takes the default of any other option that is still
 * loading. Once the owner is disposed, `setFocusedIndex` and the handlers do nothing.
 *
 * ```tsx
 * const { getItemProps } = createRovingIndex({ total: () => props.tools.length });
 * return (
 *   <div role="toolbar" aria-label="Text">
 *     <For each={props.tools}>
 *       {(tool, index) => <button {...getItemProps({ index: index() })}>{tool.name}</button>}
 *     </For>
 *   </div>
 * );
 * ```
 */
export function createRovingIndex(options: RovingIndexOptions): RovingIndexReturn {
  const elementsOnPage = new Map<number, HTMLElement>();
  const items = () => ({
    total: access(options.total),
    isDisabled: (index: number) => options.isItemDisabled?.(index) ?? false,
  });
  const { shown: focusedIndex, request } = createControllable<number>({
    value: () => options.focusedIndex?.(),
    first: () => access(options.initialIndex) ?? firstEnabled(items()),
    settle: (index) => settledIndex(index, items()),
    onChange: (index) => options.onFocusChange?.(index),
  });
  const setFocusedIndex = (index: number) => request(() => index);

  const moveTo = (index: number) => {
    const clicks = optionIfLoaded(() => options.activateOnFocus) ?? false;
    setFocusedIndex(index);
    const element = elementsOnPage.get(index);
    if (!element?.isConnected) return;
    moveFocus(element);
    if (clicks) element.click();
  };

  const click = createUntrackedCommand((event: MouseEvent, { index, onClick }: RovingItemInput) => {
    onClick?.(event);
    setFocusedIndex(index);
  });

  const moveByKey = createUntrackedCommand((event: KeyboardEvent, index: number) => {
    const layout = {
      orientation: optionIfLoaded(() => options.orientation) ?? "horizontal",
      direction: optionIfLoaded(() => options.dir) ?? "ltr",
      loop: optionIfLoaded(() => options.loop) ?? true,
      columns: optionIfLoaded(() => options.columns) ?? 0,
    };
    const move = moveOf(event, layout);
    if (move === undefined) return;
    const target = targetOf(move, index, items(), layout);
    if (target === index) return;
    event.preventDefault();
    event.stopPropagation();
    moveTo(target);
  });

  const pressKey = createUntrackedCommand(
    (event: KeyboardEvent, { index, onKeyDown }: RovingItemInput) => {
      onKeyDown?.(event);
      if (!event.defaultPrevented) moveByKey(event, index);
    },
  );

  return {
    focusedIndex,
    setFocusedIndex,
    getItemProps: (input) => ({
      tabindex: input.index === focusedIndex() ? 0 : -1,
      ref: (element) => {
        const { index } = input;
        const register = () => {
          elementsOnPage.set(index, element);
        };
        if (!elementsOnPage.get(index)?.isConnected) register();
        whenThePageShowsThis(register);
      },
      onClick: (event) => click(event, input),
      onKeyDown: (event) => pressKey(event, input),
    }),
  };
}
