import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, latest, untrack } from "solid-js";
import { onceMoved, placeOnceDropped } from "#/src/multi-select-states.ts";

type Side = "before" | "after";

type PillsReorder<Item> = {
  readonly items: () => readonly Item[];
  readonly onMoved: (items: readonly Item[]) => void;
  readonly isEnabled: () => boolean;
};

const pillAt = "data-pill-index";

const isRightToLeft = (element: Element) => getComputedStyle(element).direction === "rtl";

const isSame = <Item>(one: readonly Item[], other: readonly Item[]) =>
  one.length === other.length && one.every((item, index) => item === other[index]);

const onceTheDragImageIsTaken = (run: () => void) => requestAnimationFrame(run);

const pillsIn = (list: ParentNode | null) => [
  ...(list?.querySelectorAll<HTMLElement>(`[${pillAt}]`) ?? []),
];

function isOnAPillOrNowhere(list: HTMLElement): boolean {
  const { body, activeElement } = list.ownerDocument;
  const focused = (list.getRootNode() as Document | ShadowRoot).activeElement;
  return (
    activeElement === null ||
    activeElement === body ||
    pillsIn(list).some((pill) => pill === focused)
  );
}

function goesForward({ key, currentTarget }: KeyboardEvent): boolean | undefined {
  if (key !== "ArrowLeft" && key !== "ArrowRight") return undefined;
  return (key === "ArrowRight") !== isRightToLeft(currentTarget as Element);
}

/** @public */
export type PillReorderProps = Pick<
  JSX.HTMLAttributes<HTMLElement>,
  | "aria-keyshortcuts"
  | "draggable"
  | "onDragEnd"
  | "onDragLeave"
  | "onDragOver"
  | "onDragStart"
  | "onDrop"
  | "onKeyDown"
  | "onMouseDown"
  | "tabindex"
> & {
  readonly "data-pill-index": number;
  readonly "data-dragging": "true" | undefined;
  readonly "data-drag-over": Side | undefined;
};

export function createPillsReorder<Item>({ items, onMoved, isEnabled }: PillsReorder<Item>) {
  const [dragged, setDragged] = createSignal<number | undefined>(undefined);
  const [over, setOver] = createSignal<{ index: number; side: Side } | undefined>(undefined);
  let from: number | undefined;
  let list: HTMLElement | undefined;
  let wanted: { readonly items: readonly Item[]; readonly index: number } | undefined;

  createEffect(items, (now) => {
    const focus = wanted;
    wanted = undefined;
    if (focus === undefined || list === undefined || !isSame(now, focus.items)) return;
    if (!isOnAPillOrNowhere(list)) return;
    pillsIn(list)[focus.index]?.focus();
  });

  const now = () => untrack(() => latest(items));
  const move = (from: number, to: number, keepsTheFocus = false) => {
    const moved = onceMoved(now(), from, to);
    if (isSame(moved, now())) return;
    if (keepsTheFocus) wanted = { items: moved, index: to };
    onMoved(moved);
  };
  const stopDragging = () => {
    from = undefined;
    setDragged(undefined);
    setOver(undefined);
  };
  const sideOf = (event: DragEvent): Side => {
    const pill = event.currentTarget as Element;
    const { left, width } = pill.getBoundingClientRect();
    return event.clientX - left < width / 2 !== isRightToLeft(pill) ? "before" : "after";
  };

  const onPill = (index: () => number): PillReorderProps => ({
    draggable: "true" as const,
    tabindex: -1,
    get "data-pill-index"() {
      return index();
    },
    "aria-keyshortcuts": "Alt+ArrowLeft Alt+ArrowRight",
    get "data-dragging"() {
      return latest(dragged) === index() ? ("true" as const) : undefined;
    },
    get "data-drag-over"() {
      return latest(over)?.index === index() ? latest(over)?.side : undefined;
    },
    onMouseDown: (event: MouseEvent) => {
      if (event.button === 0) event.stopPropagation();
    },
    onDragStart: (event: DragEvent) => {
      event.stopPropagation();
      const pill = event.currentTarget as Element;
      const { left, top } = pill.getBoundingClientRect();
      if (event.dataTransfer !== null) {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(index()));
        event.dataTransfer.setDragImage(pill, event.clientX - left, event.clientY - top);
      }
      from = index();
      onceTheDragImageIsTaken(() => setDragged(from));
    },
    onDragOver: (event: DragEvent) => {
      if (from === undefined || from === index()) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.dataTransfer !== null) event.dataTransfer.dropEffect = "move";
      setOver({ index: index(), side: sideOf(event) });
    },
    onDragLeave: (event: DragEvent) => {
      const next = event.relatedTarget;
      if (next instanceof Node && (event.currentTarget as Node).contains(next)) return;
      setOver((held) => (held?.index === index() ? undefined : held));
    },
    onDrop: (event: DragEvent) => {
      if (from === undefined) return;
      event.preventDefault();
      event.stopPropagation();
      if (from !== index()) move(from, placeOnceDropped(from, index(), sideOf(event)));
      stopDragging();
    },
    onDragEnd: stopDragging,
    onKeyDown: (event: KeyboardEvent) => {
      const forward = goesForward(event);
      if (forward === undefined) return;
      const to = forward ? index() + 1 : index() - 1;
      if (to < 0 || (event.altKey && to >= now().length)) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.altKey) {
        move(index(), to, true);
        return;
      }
      wanted = undefined;
      const pills = pillsIn(list ?? null);
      (pills[to] ?? list?.querySelector<HTMLElement>("input"))?.focus();
    },
  });

  return {
    listRef: (element: HTMLElement) => {
      list = element;
    },
    pillProps: (index: () => number) => (isEnabled() ? onPill(index) : undefined),
    onFieldKeyDown: (event: KeyboardEvent) => {
      const { value } = event.currentTarget as HTMLInputElement;
      if (!isEnabled() || event.isComposing || value.length > 0) return;
      if (goesForward(event) !== false) return;
      const last = pillsIn(list ?? null).at(-1);
      if (last === undefined) return;
      event.preventDefault();
      last.focus();
    },
  };
}
