import {
  type Accessor,
  createEffect,
  createMemo,
  createSignal,
  latest,
  mapArray,
  onCleanup,
  untrack,
} from "solid-js";
import { createVirtualizer } from "#/src/headless.ts";
import { createScrollAim } from "#/src/scroll-aim.ts";
import { placed } from "#/src/virtual-rows.ts";

/** @public */
export type VirtualRowsOptions = {
  /** The key of every row, each one once, in the order of the table. A measured height follows its key when the rows are sorted or filtered. */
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
  /** Scrolls so that the row of a key shows. `auto` scrolls only as far as it takes. It does nothing for a key the rows have not, and before the keys and the scroller are there. */
  readonly showRow: (key: string, align?: "auto" | "start" | "center" | "end") => void;
};

function withoutScrollAnchoring({ style }: HTMLElement) {
  const before = style.getPropertyValue("overflow-anchor");
  style.setProperty("overflow-anchor", "none");
  return { restore: () => style.setProperty("overflow-anchor", before) };
}

/**
 * Draws only the rows of a long table that are in view. An entry of `entries` is a row to draw or a
 * space that holds the place of the rows left out: draw a space as an empty `<tr>` of its height,
 * one for each, so that `striped` stays with its rows. Until the page has hydrated it gives the
 * first few rows, on the server too. A row that scrolls far out of view leaves the page, and focus
 * inside it is lost. Rows added above the view push it down. A scroll to the end and `showRow` keep
 * their place while the rows they draw are measured. For thousands of rows in a store, keep the keys
 * in an array of their own, so that a change of one row does not read them all again.
 * While async keys are fetched again, the rows that were there stay and scroll. Find what a row shows
 * by its key and with `latest`, as here: without `latest`, Solid holds back a new row until the fetch
 * ends, and by its index a row can show the data of another one while a new order waits.
 *
 * ```tsx
 * const plantOf = createMemo(() => new Map(plants().map((plant) => [plant.id, plant])));
 * const rows = createVirtualRows({ keys: () => [...plantOf().keys()], estimateHeight: 45 });
 * <Table.ScrollContainer
 *   minWidth={300}
 *   maxHeight={400}
 *   scrollAreaProps={{ viewportRef: rows.scrollerRef }}
 * >
 *   <Table striped>
 *     <Table.Tbody>
 *       <For each={rows.entries()}>
 *         {(entry) =>
 *           entry.kind === "space" ? (
 *             <tr aria-hidden="true">
 *               <td style={{ height: `${entry.height}px`, padding: 0 }} />
 *             </tr>
 *           ) : (
 *             <Table.Tr ref={entry.ref}>
 *               <Table.Td>{latest(plantOf).get(entry.key)?.name}</Table.Td>
 *             </Table.Tr>
 *           )
 *         }
 *       </For>
 *     </Table.Tbody>
 *   </Table>
 * </Table.ScrollContainer>
 * ```
 * @public
 */
export function createVirtualRows(options: VirtualRowsOptions): VirtualRows {
  const [scroller, setScroller] = createSignal<HTMLElement>();
  const [changes, setChanges] = createSignal(0);
  const given = createMemo(options.keys);
  const keys = createMemo(() => latest(given));
  const indexes = createMemo(() => new Map(keys().map((key, index) => [key, index])));
  const virtualizer = createVirtualizer({
    count: () => untrack(keys).length,
    key: (index) => untrack(keys)[index] ?? "",
    estimate: () => untrack(() => options.estimateHeight),
    get scrollMargin() {
      return untrack(() => options.headerHeight);
    },
    get overscan() {
      return untrack(() => options.overscan);
    },
  });
  const aim = createScrollAim(() => untrack(keys));
  const measuring = { now: false, moved: false };
  const changed = () => {
    measuring.moved ||= measuring.now;
    setChanges((count) => count + 1);
  };
  const measured = (index: number, element: HTMLElement) => {
    measuring.now = true;
    const forget = virtualizer.measure(index, element);
    measuring.now = false;
    return forget;
  };
  createEffect(changes, () => {
    if (!measuring.moved) return;
    measuring.moved = false;
    aim.goAgain();
  });
  onCleanup(virtualizer.subscribe(changed));
  const shown = createMemo(() => {
    changes();
    const { length } = keys();
    return placed(virtualizer.items(), length, virtualizer.size());
  });
  createEffect(
    () => [keys(), options.estimateHeight, options.headerHeight, options.overscan],
    () => {
      virtualizer.refresh();
      changed();
    },
  );
  const scrollerOnceKeysCame = createMemo(() => {
    keys();
    return scroller();
  });
  createEffect(scrollerOnceKeysCame, (element) => {
    if (element === undefined) return;
    const anchoring = withoutScrollAnchoring(element);
    const letGo = aim.connect(element);
    const disconnect = virtualizer.connect(element);
    return () => {
      disconnect();
      letGo();
      anchoring.restore();
    };
  });

  const entries = mapArray(
    shown,
    (entry): VirtualRow | VirtualSpace => {
      const first = untrack(entry);
      if (first.kind === "space") {
        return {
          kind: "space",
          get height() {
            return entry().height;
          },
        };
      }
      const { key } = first.row;
      const index = createMemo(() => indexes().get(key) ?? first.row.index);
      const [drawn, setDrawn] = createSignal<HTMLElement>();
      createEffect(
        () => ({ element: drawn(), at: index() }),
        ({ element, at }) => {
          if (element !== undefined) return measured(at, element);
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
      if (!aim.isConnected()) return;
      const index = untrack(indexes).get(key);
      if (index !== undefined) aim.goTo(() => virtualizer.scrollToIndex(index, { align }));
    },
  };
}
