import { createSwipeActions, definePrimitive } from "#/src/headless.ts";
import {
  type SwipeAway,
  awayOf,
  isLeaving,
  leaves,
  type Leaving,
  nothingLeaves,
  onlyCloses,
  type OpenRow,
  opensAt,
  returns,
  type SwipeSide,
} from "#/src/swipe-row-states.ts";

type Draft = { readonly key: string; readonly x: number; readonly full: boolean };

type State = { open: OpenRow | null; swiping: Draft | null; leaving: Leaving };

type Options = {
  readonly ask: (next: OpenRow | null) => void;
  readonly isOff: (key: string) => boolean;
  readonly takesFullSwipe: (key: string) => boolean;
  readonly onLeave: (key: string, side: SwipeSide) => void;
  readonly regainFocus: (key: string) => void;
  readonly onResize: (key: string) => void;
};

type RowProps = { value: string };
type ActionsProps = { value: string; row: string; side: SwipeSide };

const isSameRow = (one: OpenRow | null, other: OpenRow | null) =>
  one?.key === other?.key && one?.side === other?.side;

const mark = (on: boolean) => (on ? "" : undefined);

type Observers = Partial<Pick<typeof globalThis, "ResizeObserver">>;

function watchSizes(onResize: (resized: readonly HTMLElement[]) => void) {
  const { ResizeObserver }: Observers = globalThis;
  if (ResizeObserver === undefined) return undefined;
  return new ResizeObserver((entries) =>
    onResize(entries.map(({ target }) => target).filter((target) => target instanceof HTMLElement)),
  );
}

export const swipeRows = definePrimitive({
  name: "swipe-actions",
  options: {
    ask: "callback",
    isOff: "callback",
    takesFullSwipe: "callback",
    onLeave: "callback",
    regainFocus: "callback",
    onResize: "callback",
  },
  state: (_options: Options): State => ({ open: null, swiping: null, leaving: nothingLeaves }),
  api: (context) => {
    const { store, options } = context;
    let isPlacing = false;
    let pressed: string | undefined;
    const shelves = new Map<HTMLElement, OpenRow>();
    const shelfOf = (target: EventTarget | null) =>
      [...shelves.keys()].find((shelf) => target instanceof Node && shelf.contains(target));
    const sizes = watchSizes((resized) => {
      if (store.get().swiping !== null) return;
      for (const shelf of resized) {
        const at = shelves.get(shelf);
        if (at) options().onResize(at.key);
      }
    });
    context.onDestroy(() => sizes?.disconnect());
    const leaveHiddenActions = () => {
      const hidden = [...shelves].filter(([, at]) => !isSameRow(at, store.get().open));
      const left = hidden.find(([shelf]) => shelf.contains(document.activeElement));
      for (const [shelf] of hidden) shelf.inert = true;
      if (left) options().regainFocus(left[1].key);
    };
    const asks: typeof store = {
      ...store,
      set: ({ open, ...others }) => {
        if (open === undefined || isPlacing || isSameRow(open, store.get().open)) {
          store.set(open === undefined ? others : { ...others, open });
          return;
        }
        store.set(others);
        options().ask(open);
        if (store.get().open !== null && !isSameRow(open, store.get().open)) {
          queueMicrotask(() => place(store.get().open));
        }
      },
    };
    const leave = (key: string, away: SwipeAway) => {
      const wasOpen = store.get().open?.key === key;
      store.set({ leaving: leaves(store.get(), key, away) });
      if (wasOpen) {
        place(null);
        options().ask(null);
      }
    };
    const swipe = createSwipeActions<State>(
      { store: asks, onDestroy: context.onDestroy },
      {
        key: "open",
        draft: "swiping",
        disabled: (key) => options().isOff(key) || isLeaving(store.get(), key),
        get onFullSwipe() {
          if (pressed === undefined || !options().takesFullSwipe(pressed)) return undefined;
          return (key: string, side: SwipeSide) => {
            const toTheRight = (store.get().swiping?.x ?? 0) > 0;
            leave(key, { side, toTheRight, isCovered: true });
            options().onLeave(key, side);
            return true;
          };
        },
      },
    );
    const place = (asked: OpenRow | null) => {
      const next = opensAt(store.get(), asked);
      isPlacing = true;
      try {
        if (next === null || !swipe.show(next.key, next.side)) swipe.close();
      } finally {
        isPlacing = false;
      }
      leaveHiddenActions();
    };
    return {
      swipe,
      place,
      onPointerDown: (event: PointerEvent, key: string, element: HTMLElement) => {
        if (event.isPrimary) pressed = key;
        swipe.pointerdown(event, key, element);
      },
      onKeyDown: (event: KeyboardEvent, key: string, row: HTMLElement) => {
        const isOurs = event.target === row || shelfOf(event.target) !== undefined;
        if (!isOurs && event.key !== "Escape") return;
        if (swipe.keydown(event, key)) leaveHiddenActions();
      },
      bindActions: (shelf: HTMLElement, key: string, side: SwipeSide) => {
        shelves.set(shelf, { key, side });
        sizes?.observe(shelf, { box: "border-box" });
        const unbind = swipe.bindActions(shelf, key, side);
        return () => {
          sizes?.unobserve(shelf);
          shelves.delete(shelf);
          unbind();
        };
      },
      leave,
      comesBack: (key: string) => {
        store.set({ leaving: returns(store.get(), key) });
      },
      onlyCloses: (key: string) => onlyCloses(store.get(), key),
      canMove: (key: string) =>
        !options().isOff(key) && [...shelves.values()].some((at) => at.key === key),
    };
  },
  slots: (slot) => ({
    row: slot<RowProps>({
      props: { value: "string" },
      attrs: (state, { key }) => ({ "data-leaving": mark(isLeaving(state, key)) }),
      on: {
        pointerdown: (event, { el, api, key }) => {
          if (el) api.onPointerDown(event, key, el);
        },
        keydown: (event, { el, api, key }) => {
          if (el) api.onKeyDown(event, key, el);
        },
      },
      bind: (element, { api, key }) => api.swipe.bindRow(element, key),
    }),
    content: slot<RowProps>({
      props: { value: "string" },
      attrs: (state, { api, key }) => {
        const away = awayOf(state, key);
        const { style, ...moved } = api.swipe.contentAttrs(state, key);
        if (away) return { ...moved, style: `--swipe-x:${away.toTheRight ? "100%" : "-100%"}` };
        return { ...moved, style: moved["data-swipe"] === undefined ? undefined : style };
      },
    }),
    actions: slot<ActionsProps>({
      props: { value: "string", row: "string", side: "string" },
      attrs: (state, { api, props: { row, side } }) => {
        const away = awayOf(state, row);
        const moved = api.swipe.contentAttrs(state, row);
        const shown = away?.side ?? moved["data-swipe"];
        return {
          ...api.swipe.actionsAttrs(state, row, side),
          "data-shown": mark(shown === side),
          "data-swiping": moved["data-swiping"],
          "data-full": mark(shown === side && (away?.isCovered ?? moved["data-full"] === "")),
        };
      },
      bind: (element, { api, props: { row, side } }) => api.bindActions(element, row, side),
    }),
  }),
});
