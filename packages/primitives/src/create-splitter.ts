import { createSplitterPanes } from "#/src/internal-splitter.ts";
import type { SplitterOptions, SplitterReturn } from "#/src/types.ts";

/**
 * Panes a user resizes by the handles between them: by dragging one, with the keyboard, or from
 * code. It renders nothing. Put `ref` on the flex container that holds the panes and the handles,
 * spread `getHandleProps` on each handle, and give each pane its `getPaneStyle`.
 *
 * Arrow keys move a focused handle by `step`, and by `shiftStep` with Shift. Home and
 * End move it as far as the panes let it go. The handle tells assistive technology those two sizes,
 * or the `min` and the `max` of the pane before it when `redistribute` is a function. Enter
 * collapses or expands the smaller `collapsible` pane beside it. A double click gives the two panes
 * their default ratio.
 *
 * A drag resizes at most once per animation frame, and only once the pointer has moved. It opens a
 * collapsed pane when it reaches its `collapseThreshold`. It belongs to the pointer that pressed the
 * handle, which the handle captures, so another finger or a frame under the pointer does not
 * disturb it, and the pointer keeps the handle's `cursor`. A pointer that pressed an element inside
 * the handle is captured once it leaves the handle, so a button there gets its click. The drag
 * ends when the pointer is released or cancelled, when the handle is disabled, at the next event of
 * a pointer once the handle has left the page, and when the owner is disposed, which calls
 * `onResizeEnd` a microtask later. No text is selected meanwhile. Give the handle a name, and
 * `touch-action: none`, or a touch scrolls the page instead.
 *
 * With a size in `px` or `rem`, the open panes are put back within their `min` and `max` when the
 * container is first measured and each time its size or its handles change, or once a drag that is going
 * on has ended. That calls `onSizeChange`. A container too small for every `min` changes
 * nothing.
 *
 * Each request decides on the sizes staged by the requests before it in the same tick, and one that
 * changes nothing calls nothing. A change of the number of panes gives every pane its `defaultSize`,
 * unless `setSizes` gives sizes for the new number in the same update.
 *
 * While `panels` or `sizes` loads for the first time, `sizes` waits for it, and a command throws
 * Solid's `NotReadyError` and changes nothing. A press, a key or a command takes the default of any
 * other option that is still loading. Once the owner is disposed,
 * every command and handler does nothing.
 *
 * ```tsx
 * const splitter = createSplitter({
 *   panels: [{ defaultSize: 30, min: 10, collapsible: true }, { defaultSize: 70 }],
 * });
 * return (
 *   <div ref={splitter.ref} style={{ display: "flex" }}>
 *     <nav style={{ ...splitter.getPaneStyle(0), overflow: "auto" }} />
 *     <div aria-label="Sidebar" {...splitter.getHandleProps({ index: 0 })} class="handle" />
 *     <main style={{ ...splitter.getPaneStyle(1), overflow: "auto" }} />
 *   </div>
 * );
 * ```
 */
export function createSplitter<E extends Element = HTMLElement>(
  options: SplitterOptions,
): SplitterReturn<E> {
  return createSplitterPanes(options);
}
