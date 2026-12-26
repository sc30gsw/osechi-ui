import { access } from "#/src/internal-access.ts";
import { containsComposed, deepActiveElement } from "#/src/internal-active.ts";
import { createElementAttachmentWhen } from "#/src/internal-attachment.ts";
import { focusFirst, isFocusTarget, moveFocus } from "#/src/internal-focus.ts";
import { firstTaking, holdsTab, takesFirstFocus } from "#/src/internal-focus-decisions.ts";
import { isComposing } from "#/src/internal-hotkey.ts";
import { disposeAll, handleEvent, watchEvents } from "#/src/internal-listener.ts";
import { isHtmlElement, viewOf } from "#/src/internal-node.ts";
import { initialFocusCandidates, tabTargetsFrom } from "#/src/internal-tabbable.ts";
import type { MaybeAccessor, RefSetter } from "#/src/types.ts";

const asksForTraps = "osechi-focus-trap-asks";

const hasTabStopsOfItsOwn =
  "audio, video, iframe, object, embed, input:is([type=date], [type=time], [type=datetime-local], [type=month], [type=week])";

function liesOutside(box: DOMRect, view: Window | null): boolean {
  return (
    view !== null &&
    (box.top < 0 || box.left < 0 || box.bottom > view.innerHeight || box.right > view.innerWidth)
  );
}

function focusInitially(container: HTMLElement): void {
  const target = focusFirst(initialFocusCandidates(container), { preventScroll: true });
  if (target === undefined) {
    moveFocus(container, { preventScroll: true });
  } else if (liesOutside(target.getBoundingClientRect(), target.ownerDocument.defaultView)) {
    target.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
}

function focusByTab(targets: Iterable<Element>): void {
  firstTaking(targets, (target) => {
    if (!isFocusTarget(target)) return false;
    const stopSelecting = watchEvents(target, ["focus"], () => {
      if (isHtmlElement(target) && target.localName === "input") {
        (target as HTMLInputElement).select();
      }
    });
    const taken = moveFocus(target);
    stopSelecting();
    return taken;
  });
}

function trapsAround(active: Element): HTMLElement[] {
  const around: HTMLElement[] = [];
  const answer = (container: HTMLElement) => {
    around.push(container);
  };
  active.dispatchEvent(
    new CustomEvent(asksForTraps, { bubbles: true, composed: true, detail: answer }),
  );
  return around;
}

function movesFocusByTab(event: KeyboardEvent): boolean {
  return (
    event.key === "Tab" && !event.ctrlKey && !event.altKey && !event.metaKey && !isComposing(event)
  );
}

type TabPress = { readonly active: Element; readonly targets: readonly Element[] };

function tabPressIn(container: HTMLElement, event: KeyboardEvent): TabPress | undefined {
  if (!movesFocusByTab(event)) return undefined;
  const active = deepActiveElement(container.ownerDocument);
  if (active === null || !holdsTab(container, trapsAround(active))) return undefined;
  return { active, targets: tabTargetsFrom(container, active, event.shiftKey) };
}

function trap(container: HTMLElement, focusedBefore: Element | null): () => void {
  const view = viewOf(container) ?? window;
  const correction: { pending: ReturnType<typeof setTimeout> | undefined } = {
    pending: undefined,
  };
  const correctOnNextTask = (event: KeyboardEvent, { active, targets }: TabPress) => {
    clearTimeout(correction.pending);
    correction.pending = setTimeout(() => {
      const landed = deepActiveElement(container.ownerDocument);
      if (event.defaultPrevented || landed === active || landed === targets[0]) return;
      focusByTab([...targets, active]);
    }, 0);
  };
  const initial = setTimeout(() => {
    const active = deepActiveElement(container.ownerDocument);
    const isInside = (at: Element | null) => at !== null && containsComposed(container, at);
    if (takesFirstFocus(focusedBefore, active, isInside)) focusInitially(container);
  }, 0);
  return disposeAll([
    () => clearTimeout(initial),
    () => clearTimeout(correction.pending),
    watchEvents(container, [asksForTraps], (event) => {
      const answer: unknown = Reflect.get(event, "detail");
      if (typeof answer === "function") answer(container);
    }),
    watchEvents(view, ["keydown"], (event) => {
      const press = tabPressIn(container, event);
      if (press !== undefined) correctOnNextTask(event, press);
    }),
    handleEvent(view, "keydown", (event) => {
      if (!movesFocusByTab(event)) return;
      clearTimeout(correction.pending);
      const press = tabPressIn(container, event);
      if (press === undefined) return;
      if (press.active.matches(hasTabStopsOfItsOwn)) {
        correctOnNextTask(event, press);
        return;
      }
      event.preventDefault();
      focusByTab(press.targets);
    }),
  ]);
}

/**
 * Keeps Tab and Shift+Tab inside the element its ref is on while `active` (default `true`, live) is
 * on, for a surface the platform does not contain. A modal `<dialog>` opened with `showModal()`
 * needs no trap.
 *
 * When the trap turns on, focus moves on the next task to the container if it is marked
 * `data-autofocus` and can take focus, else the first element inside it marked `data-autofocus`,
 * else the first tab stop, else the first focusable element, else the container, without
 * scrolling, and the element is then scrolled into view only if it lies outside the viewport
 * (WCAG 2.4.11). Focus that moves to another element inside before that task stays there, also when
 * an effect of the update that turned the trap on moves it.
 *
 * The trap holds the Tab key and nothing else. While focus is inside, Tab moves it to the next tab
 * stop of the container and Shift+Tab to the one before, both wrap at the ends, and the text of an
 * input that Tab reaches is selected. An element that does not take focus, such as a link without
 * `href`, is passed over, and focus stays where it is when no other stop takes it. A click or a
 * script moves focus out of the container freely, and the trap then leaves Tab to the browser until
 * focus is inside again. So it does when the focused element is removed or hidden: the browser
 * decides where the next Tab goes, which may be outside.
 *
 * A widget inside that handles Tab itself and prevents its default, such as an editor that inserts a
 * tab character, keeps it. A Tab pressed while an input method composes text, or with Ctrl, Alt or
 * Meta, is not the trap's. An element with stops of its own, such as a date input or a video with
 * controls, keeps the browser's Tab among them, and focus that leaves it for anywhere but the next
 * stop of the container is brought to that stop on the next task. So is focus after a Tab whose
 * propagation a handler inside stopped. A page inside a frame takes its own keys, so Tab past the
 * last stop of an `<iframe>` goes where the browser sends it. Nor does Tab stop inside a closed
 * shadow root, at an element that takes focus only because it scrolls, or at a `<details>` with no
 * `<summary>`, which no script can focus.
 *
 * Of nested traps that are on, the innermost one that holds focus holds Tab. Traps side by side hold
 * Tab each while focus is in it. Turning `active` off lets Tab go at once, so the caller's Escape or
 * close action releases focus (WCAG 2.1.2).
 *
 * ```tsx
 * const trap = createFocusTrap(() => props.opened);
 * return <div ref={trap} role="dialog" aria-label="Filters" tabindex="-1">...</div>;
 * ```
 */
export function createFocusTrap(active?: MaybeAccessor<boolean>): RefSetter<HTMLElement> {
  const before: { container?: HTMLElement; focused: Element | null } = { focused: null };
  const noteFocus = () => {
    if (before.container) before.focused = deepActiveElement(before.container.ownerDocument);
  };
  const attach = createElementAttachmentWhen<HTMLElement, true>(
    (container) => trap(container, before.focused),
    () => {
      if (!access(active ?? true)) return undefined;
      noteFocus();
      return true;
    },
  );
  return (container) => {
    before.container = container;
    noteFocus();
    attach(container);
  };
}
