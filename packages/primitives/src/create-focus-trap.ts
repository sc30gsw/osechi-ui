import { access } from "#/src/internal-access.ts";
import { createElementAttachmentWhen } from "#/src/internal-attachment.ts";
import { activeElementOf, containsComposed, deepActiveElement } from "#/src/internal-active.ts";
import { focusFirst, moveFocus } from "#/src/internal-focus.ts";
import {
  bringBackEdge,
  type FocusSide,
  guards,
  newerAfter,
} from "#/src/internal-focus-decisions.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import { isHtmlElement, isNode, isShadowRoot, viewOf } from "#/src/internal-node.ts";
import { initialFocusCandidates, tabStopCandidates } from "#/src/internal-tabbable.ts";
import type { MaybeAccessor, RefSetter } from "#/src/types.ts";

const activated = "osechi-focus-trap-activated";
const released = "osechi-focus-trap-released";
const focusin = "focusin";
const focusout = "focusout";
const blur = "blur";

function liesOutside(box: DOMRect, view: Window | null): boolean {
  return (
    view !== null &&
    (box.top < 0 || box.left < 0 || box.bottom > view.innerHeight || box.right > view.innerWidth)
  );
}

function frameFocusedOutside(container: HTMLElement): HTMLIFrameElement | undefined {
  const active = deepActiveElement(container.ownerDocument);
  return isHtmlElement(active) &&
    active.localName === "iframe" &&
    !containsComposed(container, active)
    ? (active as HTMLIFrameElement)
    : undefined;
}

function holdsFocus(container: HTMLElement): boolean {
  const active = activeElementOf(container);
  return active !== null && container.contains(active);
}

function comesBefore(node: Node, container: HTMLElement): boolean {
  const anchor: { at: Node } = { at: container };
  while (anchor.at.getRootNode() !== node.getRootNode()) {
    const root = anchor.at.getRootNode();
    if (!isShadowRoot(root)) break;
    anchor.at = root.host;
  }
  return (anchor.at.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_PRECEDING) !== 0;
}

function sideOf(container: HTMLElement, landed: Node): FocusSide {
  if (holdsFocus(container)) return "inside";
  return comesBefore(activeElementOf(container) ?? landed, container) ? "before" : "after";
}

function focusEdge(container: HTMLElement, last: boolean): void {
  if (!focusFirst(tabStopCandidates(container, last))) moveFocus(container);
}

function focusInitially(container: HTMLElement): void {
  const target = focusFirst(initialFocusCandidates(container), { preventScroll: true });
  if (target === undefined) {
    moveFocus(container, { preventScroll: true });
  } else if (liesOutside(target.getBoundingClientRect(), target.ownerDocument.defaultView)) {
    target.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
}

function trap(container: HTMLElement): () => void {
  const token = Symbol(activated);
  const view = viewOf(container) ?? window;
  const stack: { newer: ReadonlySet<unknown> } = { newer: new Set() };
  const frameCheck: { pending: ReturnType<typeof setTimeout> | undefined } = {
    pending: undefined,
  };
  const bringBack = (landed: Node, fromOutsideThePage: boolean) => {
    if (!guards(stack.newer)) return;
    const edge = bringBackEdge({
      guards: true,
      side: sideOf(container, landed),
      fromOutsideThePage,
    });
    if (edge !== undefined) focusEdge(container, edge === "last");
  };
  const bringBackFromFrame = () => {
    const frame = frameFocusedOutside(container);
    if (frame !== undefined) bringBack(frame, false);
  };
  const bringBackFromFrameOnNextTask = () => {
    clearTimeout(frameCheck.pending);
    frameCheck.pending = setTimeout(bringBackFromFrame, 0);
  };
  const removeListeners = disposeAll([
    watchEvents(container.ownerDocument, [activated], (event) => {
      const detail: unknown = Reflect.get(event, "detail");
      stack.newer = newerAfter(stack.newer, token, { activated: detail });
    }),
    watchEvents(container.ownerDocument, [released], (event) => {
      const detail: unknown = Reflect.get(event, "detail");
      stack.newer = newerAfter(stack.newer, token, { released: detail });
    }),
    watchEvents(container.ownerDocument, [focusin], (event) => {
      if (isNode(event.target)) bringBack(event.target, event.relatedTarget === null);
    }),
    watchEvents(container, [focusout], (event) => {
      if (event.relatedTarget === null) bringBackFromFrameOnNextTask();
    }),
    watchEvents(view, [blur], () => {
      bringBackFromFrame();
      bringBackFromFrameOnNextTask();
    }),
  ]);
  container.ownerDocument.dispatchEvent(new CustomEvent(activated, { detail: token }));
  const initial = setTimeout(() => {
    if (guards(stack.newer)) focusInitially(container);
  }, 0);
  return () => {
    clearTimeout(initial);
    clearTimeout(frameCheck.pending);
    removeListeners();
    container.ownerDocument.dispatchEvent(new CustomEvent(released, { detail: token }));
  };
}

/**
 * Keeps keyboard focus inside the element its ref is on while `active` (default `true`, live) is
 * on, for a surface the platform does not contain. A modal `<dialog>` opened with `showModal()`
 * needs no trap.
 *
 * When the trap turns on, focus moves on the next task to the container if it is marked
 * `data-autofocus` and can take focus, else the first element inside it marked `data-autofocus`,
 * else the first tab stop, else the first focusable element, else the container, without
 * scrolling, and the element is then scrolled into view only if it lies outside the viewport
 * (WCAG 2.4.11).
 *
 * Tab and Shift+Tab are the browser's own: the trap neither reads nor prevents them, so a widget
 * inside that handles Tab itself, such as an editor that inserts a tab character, keeps it. The
 * trap watches where focus goes instead. When focus moves from an element of the page to one
 * outside the container, by Tab, a click, a script or a frame, it moves on to the container's
 * first tab stop if the element that took it follows the container in the document, and to its
 * last tab stop if it comes before. So Tab wraps at both ends. One case is the engine's. Where an
 * engine starts Shift+Tab from the document's selection, as Firefox does, Shift+Tab pressed while
 * focus is on the container itself, as after a click on its text or when it holds no tab stop,
 * with the selection inside the container and no tab stop before the selection, takes focus out of
 * the trap's document without landing on an element of it. The same key does the same there from
 * the same element with no trap on it and from a modal `<dialog>`. Focus then goes to the page that
 * embeds the document when the trap is in a frame, and, by inference, to the browser's own controls
 * when nothing embeds it. Focus that lands outside the container with nothing focused before it in
 * the document moves to the first tab stop, so focus that comes back lands in the trap. Each move
 * is confirmed, and an element that does not take focus, such as a link without `href`, is passed
 * over for the next one. With no tab stop that takes focus, focus moves to the container, so keep
 * the container focusable with `tabindex="-1"`. Engines report a move into a frame at different
 * times, so the trap also looks on the next task after focus leaves the container or the window,
 * and brings back focus that a frame outside the container holds by then.
 *
 * Only the trap turned on last guards focus: turning one on suspends every other, in any order of
 * nesting, and turning it off or disposing it resumes them. Turning `active` off releases the trap
 * at once, so the caller's Escape or close action lets focus go (WCAG 2.1.2).
 *
 * ```tsx
 * const trap = createFocusTrap(() => props.opened);
 * return <div ref={trap} role="dialog" aria-label="Filters" tabindex="-1">...</div>;
 * ```
 */
export function createFocusTrap(active?: MaybeAccessor<boolean>): RefSetter<HTMLElement> {
  return createElementAttachmentWhen<HTMLElement, HTMLElement>(
    (container) => trap(container),
    (element) => (access(active ?? true) ? element : undefined),
  );
}
