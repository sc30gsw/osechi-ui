import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, flush, For, Show, untrack } from "solid-js";
import { overflowListVariables } from "#/src/OverflowList.variables.ts";
import { type FitSizes, fittingCount, sameSizes } from "#/src/overflow-list-fit.ts";
import { readSizes } from "#/src/overflow-list-sizes.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--ol-gap": tokens["--osechi-spacing-xs"],
    contain: "layout style",
    display: "flex",
    flexWrap: "wrap",
    gap: "var(--ol-gap)",
  },
});

const overflowStyle = { display: "contents" } as const;

export type OverflowListProps<Item = unknown> = ElementProps<
  "div",
  typeof styles,
  {
    /** The items to show, in order. */
    data: readonly Item[];
    /** Draws an item as one element. Hidden and absolutely positioned elements beside it, such as a dropdown, take no space. */
    renderItem(item: Item, index: number): JSX.Element;
    /** Draws what stands for the items that do not fit, such as their number. It is given those items, and is called again when they change. */
    renderOverflow(items: readonly Item[]): JSX.Element;
    /** How many rows the items may take, 1 unless given. */
    maxRows?: number;
    /** The most items shown, however many fit. */
    maxVisibleItems?: number;
    /** The fewest items shown, even where they do not fit. `maxVisibleItems` wins over it. */
    minVisibleItems?: number;
    /** The space between the items: a key of the `spacing` scale, a number of pixels or any CSS length. */
    gap?: VariableProp<typeof overflowListVariables, "ol-gap">;
    /** The end from which items are taken away: `end` hides the last ones, and `start` the first. */
    collapseFrom?: "start" | "end";
    /** A key that names an item. Give it when `data` is written anew with equal items, so the list measures only when a key or its place changes. The items themselves are compared unless given. */
    getItemKey?(item: Item, index: number): string | number;
    children?: never;
  }
>;

const defaults = defaultsOf<OverflowListProps>(overflowListVariables)({
  collapseFrom: "end",
  maxRows: 1,
});

const wholeItems = (count: number | undefined) => Math.max(0, Math.floor(count ?? 0) || 0);

const sameEntries = (one: readonly unknown[], other: readonly unknown[]) =>
  one.length === other.length && one.every((entry, index) => Object.is(entry, other[index]));

function Rest(props: { children: JSX.Element; ref: (element: HTMLDivElement) => void }) {
  return (
    <div ref={props.ref} style={overflowStyle}>
      {props.children}
    </div>
  );
}

export function OverflowList<Item>(rawProps: OverflowListProps<Item>) {
  const props = withDefaults(defaults, rawProps);
  let list: HTMLDivElement | undefined;
  let overflow: HTMLDivElement | undefined;
  const standing = () => (overflow?.isConnected ? overflow : undefined);
  const total = () => props.data.length;
  const most = () =>
    props.maxVisibleItems === undefined || props.maxVisibleItems === Number.POSITIVE_INFINITY
      ? total()
      : Math.min(total(), wholeItems(props.maxVisibleItems));
  const fewest = () => Math.min(most(), wholeItems(props.minVisibleItems));
  const [fitting, setFitting] = createSignal(Number.POSITIVE_INFINITY);
  const [measuring, setMeasuring] = createSignal(false);
  const shown = () => Math.min(fitting(), most());
  const fromStart = () => props.collapseFrom === "start";
  const drawn = createMemo(
    () => {
      const count = measuring() ? most() : shown();
      return fromStart() ? props.data.slice(total() - count) : props.data.slice(0, count);
    },
    { equals: sameEntries },
  );
  const left = createMemo(
    () => (fromStart() ? props.data.slice(0, total() - shown()) : props.data.slice(shown())),
    { equals: sameEntries },
  );
  const keys = createMemo(
    () => props.data.map((item, index) => props.getItemKey?.(item, index) ?? item),
    {
      equals: sameEntries,
    },
  );
  const { root } = createParts(overflowListVariables, styles, props, {
    keep: [
      "collapseFrom",
      "data",
      "getItemKey",
      "maxRows",
      "maxVisibleItems",
      "minVisibleItems",
      "renderItem",
      "renderOverflow",
    ],
    variables: { "ol-gap": "gap" },
  });
  const fit = (element: HTMLElement) => {
    setMeasuring(true);
    flush();
    const { available, gap, items } = readSizes(element, standing());
    const countWith = (overflowWidth: number | undefined) =>
      untrack(() =>
        Math.max(
          fewest(),
          fittingCount(
            { available, gap, items, overflow: overflowWidth },
            { collapseFrom: props.collapseFrom, maxRows: props.maxRows, total: total() },
          ),
        ),
      );
    const settle = (count: number): void => {
      setFitting(count);
      flush();
      const next = countWith(readSizes(element, standing()).overflow);
      if (next < count) settle(next);
    };
    setMeasuring(false);
    settle(countWith(undefined));
  };
  const fitsAnewWith = createMemo(
    () => [keys(), most(), fewest(), props.maxRows, props.collapseFrom, props.gap],
    { equals: sameEntries },
  );
  createEffect(fitsAnewWith, () => {
    const element = list;
    if (element === undefined || typeof ResizeObserver === "undefined") return undefined;
    let settled: FitSizes | undefined;
    const sizes = new ResizeObserver(() => {
      if (settled !== undefined && sameSizes(settled, readSizes(element, standing()))) return;
      fit(element);
      settled = readSizes(element, standing());
    });
    const watchChildren = () => {
      for (const child of [...element.children, ...(standing()?.children ?? [])]) {
        sizes.observe(child);
      }
    };
    const children = new MutationObserver((changes) => {
      if (changes.some(({ target }) => target === element || target === overflow)) watchChildren();
    });
    children.observe(element, { childList: true, subtree: true });
    sizes.observe(element);
    watchChildren();
    return () => {
      children.disconnect();
      sizes.disconnect();
    };
  });
  const rest = () => (
    <Show when={left().length > 0}>
      <Rest ref={(element) => (overflow = element)}>{props.renderOverflow(left())}</Rest>
    </Show>
  );
  return (
    <div {...root} ref={[untrack(() => root.ref) ?? [], (element) => (list = element)]}>
      <Show when={fromStart()}>{rest()}</Show>
      <For each={drawn()}>
        {(item, index) => {
          const place = createMemo(() => (fromStart() ? total() - drawn().length : 0) + index());
          return <>{props.renderItem(item, place())}</>;
        }}
      </For>
      <Show when={!fromStart()}>{rest()}</Show>
    </div>
  );
}

OverflowList.classes = { root: stableClass("OverflowList", "root") };
OverflowList.extend = extend<OverflowListProps>;
OverflowList.withProps = withProps(OverflowList);
