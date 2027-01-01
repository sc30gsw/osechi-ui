import {
  type Accessor,
  createEffect,
  createMemo,
  createSignal,
  flush,
  onCleanup,
  untrack,
} from "solid-js";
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
const limits = ["--drag-min", "--drag-max"] as const;

function keepInTheList(element: HTMLElement): void {
  const list = element.parentElement ?? element;
  const toTheTop = list.offsetTop - element.offsetTop;
  const room = list.offsetHeight - element.offsetHeight;
  element.style.setProperty(limits[0], `${toTheTop}px`);
  element.style.setProperty(limits[1], `${toTheTop + room}px`);
}

type Change = { readonly isSameItems: boolean; readonly kept: HTMLElement | undefined };

function glide(items: readonly HTMLElement[], change: () => Change): void {
  const before = items.map((item) => item.getBoundingClientRect().top);
  const { isSameItems, kept } = change();
  for (const item of items)
    for (const animation of item.getAnimations()) if (animation.id === gliding) animation.cancel();
  kept?.scrollIntoView({ block: "nearest" });
  if (!isSameItems || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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

type Press = { readonly pointerId: number; readonly y: number; readonly listTop: number };

type DraggedItem = {
  readonly element: HTMLElement;
  readonly others: () => readonly HTMLElement[];
  readonly moveTo: (index: number) => void;
};

function followScroll({ element, others, moveTo }: DraggedItem, press: Press): () => void {
  const list = element.parentElement ?? element;
  const ending = new AbortController();
  const page = { capture: true, passive: true, signal: ending.signal };
  let pointerY = press.y;
  const follow = () => {
    element.style.setProperty(scrolledBy, `${press.listTop - list.getBoundingClientRect().top}px`);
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
      if (event.pointerId !== press.pointerId) return;
      pointerY = event.clientY;
      edges.update(event.clientX, event.clientY);
    },
    page,
  );
  for (const root of [document, element.getRootNode()])
    root.addEventListener("scroll", follow, page);
  return () => {
    ending.abort();
    edges.stop();
    for (const name of [scrolledBy, ...limits]) element.style.removeProperty(name);
  };
}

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

type HeldKeys = { readonly keys: string[]; readonly round: number };

const memberOf = ({ round }: HeldKeys, key: string) => `${round}/${key}`;

const keyOf = (member: string) => member.slice(member.indexOf("/") + 1);

function isSameOrder(one: readonly string[], other: readonly string[]): boolean {
  return one.length === other.length && one.every((key, index) => key === other[index]);
}

/**
 * Lets the user put the items of a vertical list in another order, with a drag of a handle and with
 * the keyboard. Draw the items in the order of `order()`, which changes while an item moves.
 */
export function createReorderItems({ keys, onMove, label, message }: ReorderItems) {
  const elements = new Map<string, HTMLElement>();
  let droppedFrom: string[] | undefined;
  const held = createMemo<HeldKeys>((before) => {
    const now = keys();
    if (before === undefined) return { keys: now, round: 0 };
    const isAnswer = before.keys === droppedFrom && now !== before.keys;
    const isHidden = isAnswer && isSameOrder(now, before.keys);
    return { keys: now, round: before.round + (isHidden ? 1 : 0) };
  });
  const memberNow = (key: string) => memberOf(held(), key);
  const members = createMemo(() => held().keys.map(memberNow));
  const [draft, setDraft] = createSignal<ReorderDraft | null>(null);
  let press: Press = { pointerId: 0, y: 0, listTop: 0 };
  let stopFollowing: (() => void) | undefined;
  const behaviour = createBehaviour(reorderItems, () => ({
    value: members(),
    onMove: (order) => {
      droppedFrom = untrack(held).keys;
      onMove(order.map(keyOf));
    },
    label: (member) => label(keyOf(member)),
    message: (said) => {
      const sentence = untrack(message) ?? reorderMessage;
      return sentence({ ...said, key: keyOf(said.key) });
    },
    step: (commit) =>
      glide([...elements.values()], () => {
        const { round } = untrack(held);
        const before = untrack(draft);
        const isHeld =
          before?.pointer === false && elements.get(before.key)?.matches(":focus-within");
        commit();
        flush();
        const after = untrack(draft);
        const dragged = after?.pointer ? elements.get(after.keys[0] ?? "") : undefined;
        if (dragged) keepInTheList(dragged);
        const member = after?.pointer === false ? after.key : isHeld ? before.key : undefined;
        return {
          isSameItems: untrack(held).round === round,
          kept: member === undefined ? undefined : elements.get(member),
        };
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
      if (moving === null) droppedFrom = undefined;
      const element = moving?.pointer ? elements.get(moving.keys[0] ?? "") : undefined;
      if (element === undefined) return endDrag();
      stopFollowing ??= followScroll(
        {
          element,
          others: () =>
            members().flatMap((member) =>
              member === moving?.key ? [] : (elements.get(member) ?? []),
            ),
          moveTo: reorder.moveTo,
        },
        press,
      );
    }),
  );
  onCleanup(endDrag);
  const isMoving = (key: string) => draft()?.keys.includes(memberNow(key)) === true;
  return {
    /** The keys as the list shows them now. */
    order: createMemo((): readonly string[] => {
      const moving = draft();
      if (moving === null || !members().includes(moving.key)) return held().keys;
      return moving.order.map(keyOf);
    }),
    /** Whether the user has picked the item up. */
    isMoving,
    /** Whether a pointer drags the item. Move its element by `--drag-y` and `--drag-scrolled` then, between `--drag-min` and `--drag-max`. */
    isDragging: (key: string) => isMoving(key) && draft()?.pointer === true,
    /** Puts an item at another place at once. */
    move: (key: string, index: number) => {
      reorder.move(
        untrack(() => memberNow(key)),
        index,
      );
      const waiting = behaviour.api.draft();
      if (waiting === null) droppedFrom = undefined;
    },
    /** Ties the element of an item to its key, from the component that draws the item. */
    join: (key: Accessor<string>, element: () => HTMLElement | null) =>
      createEffect(
        () => memberNow(key()),
        (member) => {
          const item = element();
          if (item === null) return;
          elements.set(member, item);
          const leave = reorder.bind(item, { key: member, props: { value: member } });
          return () => {
            leave();
            if (elements.get(member) === item) elements.delete(member);
          };
        },
      ),
    /** The handlers of the handle of an item. */
    handle: (key: Accessor<string>) => ({
      onKeyDown: (event: KeyboardEvent) => {
        if (reorder.keydown(event, memberNow(key()))) event.stopPropagation();
      },
      onPointerDown: (event: PointerEvent) => {
        const member = memberNow(key());
        const list = elements.get(member)?.parentElement;
        press = {
          pointerId: event.pointerId,
          y: event.clientY,
          listTop: list?.getBoundingClientRect().top ?? 0,
        };
        reorder.pointerdown(event, member);
      },
    }),
  };
}
