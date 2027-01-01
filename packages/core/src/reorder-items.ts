import { type Accessor, createMemo, createSignal, flush, onCleanup, untrack } from "solid-js";
import {
  createAutoScroll,
  createBehaviour,
  createReorder,
  definePrimitive,
  type ReorderDraft,
  type ReorderMessage,
  reorderMessage,
} from "#/src/headless.ts";

export type { ReorderMessage };

type ReorderState = { value: string[]; moving: ReorderDraft | null };

type ReorderItemsOptions = {
  value: string[];
  onMove: (order: readonly string[]) => void;
  label: (key: string) => string | undefined;
  message: ((message: ReorderMessage) => string) | undefined;
  step: (commit: () => void) => void;
};

type ItemProps = { value: string };

const reorderItems = definePrimitive({
  name: "reorder-items",
  options: {
    value: "list",
    onMove: "callback",
    label: "callback",
    message: "callback",
    step: "callback",
  },
  state: (options: ReorderItemsOptions): ReorderState => ({ value: options.value, moving: null }),
  sync: ({ value }: ReorderItemsOptions) => ({ value }),
  api: (context) => ({
    draft: () => context.store.get().moving,
    reorder: createReorder<ReorderState, ItemProps>(context, {
      slot: "item",
      key: "value",
      draft: "moving",
      set: (order) => {
        context.options().onMove(order);
        return true;
      },
      label: (key) => context.options().label(key),
      message: (message) => (context.options().message ?? reorderMessage)(message),
      step: (commit) => context.options().step(commit),
    }),
  }),
  slots: (slot) => ({
    item: slot<ItemProps>({
      props: { value: "string" },
      bind: (element, part) => part.api.reorder.bind(element, part),
    }),
  }),
});

const gliding = "reorder-glide";
const scrolledBy = "--drag-scrolled";

function glide(items: readonly HTMLElement[], change: () => void): void {
  const before = items.map((item) => item.getBoundingClientRect().top);
  change();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const item of items)
    for (const animation of item.getAnimations()) if (animation.id === gliding) animation.cancel();
  const moves = items.map((item, index) => (before[index] ?? 0) - item.getBoundingClientRect().top);
  for (const [index, item] of items.entries()) {
    const from = moves[index];
    if (!from || item.hasAttribute("data-dragging")) continue;
    item.animate([{ translate: `0 ${from}px` }, { translate: "0 0" }], {
      id: gliding,
      duration: 200,
      easing: "cubic-bezier(0.2, 0, 0, 1)",
    });
  }
}

type DraggedItem = {
  readonly element: HTMLElement;
  readonly others: () => readonly HTMLElement[];
  readonly moveTo: (index: number) => void;
};

function followScroll({ element, others, moveTo }: DraggedItem, startY: number): () => void {
  const list = element.parentElement ?? element;
  const listTop = list.getBoundingClientRect().top;
  const ending = new AbortController();
  const page = { capture: true, passive: true, signal: ending.signal };
  let pointerY = startY;
  const follow = () => {
    element.style.setProperty(scrolledBy, `${listTop - list.getBoundingClientRect().top}px`);
    const isPassed = (item: HTMLElement) => {
      const { top, height } = item.getBoundingClientRect();
      return top + height / 2 < pointerY;
    };
    moveTo(others().filter(isPassed).length);
  };
  const edges = createAutoScroll({ ignore: () => element });
  document.addEventListener(
    "pointermove",
    (event) => {
      pointerY = event.clientY;
      edges.update(event.clientX, event.clientY);
    },
    page,
  );
  document.addEventListener("scroll", follow, page);
  return () => {
    ending.abort();
    edges.stop();
    element.style.removeProperty(scrolledBy);
  };
}

/** What `createReorderItems` reads and tells. */
type ReorderItems = {
  /** The keys in the order that the app holds. Return a new array each time the app has an order. */
  readonly keys: Accessor<string[]>;
  /** Receives the new order at a drop. Return it from `keys` within a second, or the item goes back. */
  readonly onMove: (order: readonly string[]) => void;
  /** The name that a screen reader says for an item. Its text without one. */
  readonly label: (key: string) => string | undefined;
  /** The sentence that a screen reader says at each step, in English unless given. */
  readonly message: () => ((message: ReorderMessage) => string) | undefined;
};

/**
 * Lets the user put the items of a vertical list in another order, with a drag of a handle and with
 * the keyboard. Draw the items in the order of `order()`, which changes while an item moves.
 */
export function createReorderItems({ keys, onMove, label, message }: ReorderItems) {
  const elements = new Map<string, HTMLElement>();
  const value = createMemo(keys);
  const [draft, setDraft] = createSignal<ReorderDraft | null>(null);
  let droppedFrom: string[] | undefined;
  let pressedAt = 0;
  let stopFollowing: (() => void) | undefined;
  const behaviour = createBehaviour(reorderItems, () => ({
    value: value(),
    onMove: (order) => {
      droppedFrom = untrack(value);
      onMove(order);
    },
    label,
    message: message(),
    step: (commit) =>
      glide([...elements.values()], () => {
        commit();
        flush();
      }),
  }));
  const { reorder } = behaviour.api;
  const endDrag = () => {
    stopFollowing?.();
    stopFollowing = undefined;
  };
  onCleanup(
    behaviour.subscribe(() => {
      const moving = behaviour.api.draft();
      setDraft(moving);
      const element = moving?.pointer ? elements.get(moving.keys[0] ?? "") : undefined;
      if (element === undefined) return endDrag();
      stopFollowing ??= followScroll(
        {
          element,
          others: () =>
            value().flatMap((key) => (key === moving?.key ? [] : (elements.get(key) ?? []))),
          moveTo: reorder.moveTo,
        },
        pressedAt,
      );
    }),
  );
  onCleanup(endDrag);
  const isMoving = (key: string) => draft()?.keys.includes(key) === true;
  return {
    /** The keys as the list shows them now. */
    order: createMemo((): readonly string[] => {
      const now = value();
      const moving = draft();
      if (moving === null || (moving.keys.length === 0 && droppedFrom !== now)) return now;
      return moving.order;
    }),
    /** Whether the user has picked the item up. */
    isMoving,
    /** Whether a pointer drags the item. Move its element by `--drag-y` and `--drag-scrolled` then. */
    isDragging: (key: string) => isMoving(key) && draft()?.pointer === true,
    /** Puts an item at another place at once. */
    move: (key: string, index: number) => reorder.move(key, index),
    /** Ties the element of an item to its key. Call what it returns when the element goes. */
    join: (key: string, element: HTMLElement) => {
      elements.set(key, element);
      const leave = reorder.bind(element, { key, props: { value: key } });
      return () => {
        leave();
        if (elements.get(key) === element) elements.delete(key);
      };
    },
    /** The handlers of the handle of an item. */
    handle: (key: Accessor<string>) => ({
      onKeyDown: (event: KeyboardEvent) => {
        if (reorder.keydown(event, key())) event.stopPropagation();
      },
      onPointerDown: (event: PointerEvent) => {
        pressedAt = event.clientY;
        reorder.pointerdown(event, key());
      },
    }),
  };
}
