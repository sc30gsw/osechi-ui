import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createResizeObserver } from "@osechi/primitives";
import { createEffect, createMemo, createSignal, onSettled, untrack } from "solid-js";
import { createDirection } from "#/src/direction.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import {
  type ScrollAreaAutosizeOwnProps,
  type ScrollAreaPart,
  scrollAreaParts,
} from "#/src/scroll-area-props.ts";
import { type Gutter, gutterOf } from "#/src/popover-scroll-area-gutter.ts";
import { ScrollArea } from "#/src/ScrollArea.tsx";
import { stableClass } from "#/src/stable-class.ts";

const gutterWidth = "var(--popover-scroll-area-gutter, 0px)";

const styles = stylex.create({
  root: {
    "--popover-scroll-area-padding": {
      default: gutterWidth,
      "[data-offset-content]": `max(${gutterWidth}, var(--scrollarea-scrollbar-size))`,
    },
    "--popover-scroll-area-padding-start": {
      default: "0px",
      "[data-bar-at-start]": "var(--popover-scroll-area-padding)",
    },
    "--popover-scroll-area-padding-end": {
      default: "var(--popover-scroll-area-padding)",
      "[data-bar-at-start]": "0px",
    },
    marginInlineEnd: { default: `calc(${gutterWidth} * -1)`, "[data-bar-at-start]": "0px" },
    marginInlineStart: { default: null, "[data-bar-at-start]": `calc(${gutterWidth} * -1)` },
  },
  content: {
    paddingInlineEnd: "var(--popover-scroll-area-padding-end)",
    paddingInlineStart: "var(--popover-scroll-area-padding-start)",
  },
});

export type PopoverScrollAreaProps = ElementProps<
  "div",
  typeof styles,
  Omit<ScrollAreaAutosizeOwnProps, "offsetScrollbars"> & {
    /** Keeps the content clear of the vertical scrollbar, also where the dropdown has less padding than the scrollbar is wide. */
    offsetScrollbars?: boolean;
  },
  ScrollAreaPart
>;

const defaults = defaultsOf<PopoverScrollAreaProps>("PopoverScrollArea")({
  offsetScrollbars: true,
  scrollbarSize: 4,
  type: "scroll",
});

const sameGutter = (one: Gutter | undefined, other: Gutter | undefined) =>
  one?.holder === other?.holder &&
  one?.width === other?.width &&
  one?.barAtStart === other?.barAtStart;

export function PopoverScrollArea(rawProps: PopoverScrollAreaProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const direction = createDirection().dir;
  let area: HTMLDivElement | undefined;
  const [placed, setPlaced] = createSignal<HTMLDivElement>();
  onSettled(() => {
    setPlaced(area);
  });
  const [watchInside, inside] = createResizeObserver();
  const [watchOutside, outside] = createResizeObserver({ box: "border-box" });
  const gutter = createMemo(
    () => {
      const element = placed();
      direction();
      inside();
      outside();
      return element && gutterOf(element, props.verticalScrollbarPosition);
    },
    { equals: sameGutter },
  );
  createEffect(
    () => gutter()?.holder,
    (holder) => {
      if (holder === undefined) return;
      watchInside(holder);
      watchOutside(holder);
    },
  );
  const { root } = createParts("PopoverScrollArea", styles, props, {
    keep: ["children", "offsetScrollbars"],
    mod: () => ({
      offsetContent: props.offsetScrollbars,
      barAtStart: gutter()?.barAtStart === true,
    }),
    keptStyle: () => {
      const measured = gutter();
      return measured === undefined
        ? {}
        : { "--popover-scroll-area-gutter": `${measured.width}px` };
    },
    wraps: scrollAreaParts,
  });
  return (
    <ScrollArea.Autosize
      {...root}
      ref={[
        (element: HTMLDivElement) => {
          area = element;
        },
        untrack(() => root.ref) ?? [],
      ]}
    >
      {props.children}
    </ScrollArea.Autosize>
  );
}

PopoverScrollArea.classes = {
  root: stableClass("PopoverScrollArea", "root"),
  viewport: stableClass("PopoverScrollArea", "viewport"),
  content: stableClass("PopoverScrollArea", "content"),
  scrollbar: stableClass("PopoverScrollArea", "scrollbar"),
  thumb: stableClass("PopoverScrollArea", "thumb"),
  corner: stableClass("PopoverScrollArea", "corner"),
};
PopoverScrollArea.extend = extend<PopoverScrollAreaProps>;
PopoverScrollArea.withProps = withProps(PopoverScrollArea);
