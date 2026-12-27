import {
  type Accessor,
  createEffect,
  createMemo,
  createSignal,
  mapArray,
  onCleanup,
  untrack,
} from "solid-js";
import { createVirtualizer } from "#/src/headless.ts";
import { heightOf, placed } from "#/src/virtual-rows.ts";

/** @public */
export type VirtualRowsOptions = {
  /** The key of every row, in the order of the table. A measured height follows its key when the rows are sorted or filtered. */
  keys: Accessor<readonly string[]>;
  /** The height of a row before it is measured, in pixels. A close guess keeps the scrollbar steady. */
  estimateHeight: number;
  /** The height of a sticky header above the rows, in pixels, so that `showRow` puts a row under it. */
  headerHeight?: number;
  /** How many rows to draw past each edge of the view, 4 unless given. */
  overscan?: number;
};

/** @public */
export type VirtualRow = {
  readonly kind: "row";
  readonly key: string;
  /** The place of the row in `keys`, from 0. It is read live, so it changes when the rows are sorted. */
  readonly index: number;
  /** Give it to the row's element, so that its real height is measured. */
  readonly ref: (element: HTMLElement) => void;
};

/** @public */
export type VirtualSpace = {
  readonly kind: "space";
  /** The height of the rows that are left out here, in pixels. It is read live, and can be 0. */
  readonly height: number;
};

/** @public */
export type VirtualRows = {
  /** The rows to draw, with a space above and below them where rows are left out. A row keeps its object while it is drawn, so `For` keeps its element. */
  readonly entries: Accessor<readonly (VirtualRow | VirtualSpace)[]>;
  /** Give it to the element that scrolls, such as `viewportRef` of a ScrollArea. */
  readonly scrollerRef: (element: HTMLElement) => void;
  /** Scrolls so that the row of a key shows. `auto` scrolls only as far as it takes. */
  readonly showRow: (key: string, align?: "auto" | "start" | "center" | "end") => void;
};

/**
 * Draws only the rows of a long table that are in view. An entry of `entries` is a row to draw or a
 * space that holds the place of the rows left out: draw a space as an empty `<tr>` of its height,
 * one for each, so that `striped` stays with its rows. Until the page has hydrated it gives the
 * first few rows, on the server too. A row that scrolls far out of view leaves the page, and focus
 * inside it is lost.
 *
 * ```tsx
 * const rows = createVirtualRows({ keys: () => plants().map(({ id }) => id), estimateHeight: 45 });
 * <Table.ScrollContainer maxHeight={400} scrollAreaProps={{ viewportRef: rows.scrollerRef }}>
 * <For each={rows.entries()}>
 * ```
 * @public
 */
export function createVirtualRows(options: VirtualRowsOptions): VirtualRows {
  const [scroller, setScroller] = createSignal<HTMLElement>();
  const [changes, setChanges] = createSignal(0);
  const indexes = createMemo(() => new Map(options.keys().map((key, index) => [key, index])));
  const virtualizer = createVirtualizer({
    count: () => untrack(options.keys).length,
    key: (index) => untrack(options.keys)[index] ?? "",
    estimate: () => options.estimateHeight,
    scrollMargin: options.headerHeight,
    overscan: options.overscan,
  });
  onCleanup(virtualizer.subscribe(() => setChanges((count) => count + 1)));
  const shown = createMemo(() => {
    changes();
    const count = options.keys().length;
    return placed(virtualizer.items(), count, virtualizer.size());
  });
  createEffect(options.keys, () => virtualizer.refresh());
  createEffect(scroller, (element) => {
    if (element !== undefined) return virtualizer.connect(element);
  });

  const entries = mapArray(
    shown,
    (entry): VirtualRow | VirtualSpace => {
      const first = untrack(entry);
      if (first.kind === "space") {
        return {
          kind: "space",
          get height() {
            return heightOf(entry());
          },
        };
      }
      const { key } = first.row;
      const index = createMemo(() => indexes().get(key) ?? first.row.index);
      const [drawn, setDrawn] = createSignal<HTMLElement>();
      createEffect(
        () => ({ element: drawn(), at: index() }),
        ({ element, at }) => {
          if (element !== undefined) return virtualizer.measure(at, element);
        },
      );
      return {
        kind: "row",
        key,
        get index() {
          return index();
        },
        ref: setDrawn,
      };
    },
    { keyed: ({ id }) => id },
  );

  return {
    entries,
    scrollerRef: setScroller,
    showRow: (key, align) => {
      const index = untrack(indexes).get(key);
      if (index !== undefined) virtualizer.scrollToIndex(index, { align });
    },
  };
}
