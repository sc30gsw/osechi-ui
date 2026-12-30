import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createSignal, onSettled, untrack } from "solid-js";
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
import { gutterOf } from "#/src/popover-scroll-area-gutter.ts";
import { ScrollArea } from "#/src/ScrollArea.tsx";
import { stableClass } from "#/src/stable-class.ts";

const gutterWidth = "var(--popover-scroll-area-gutter, 0px)";

const styles = stylex.create({
  root: {
    "--popover-scroll-area-padding": {
      default: gutterWidth,
      "[data-offset-content]": `max(${gutterWidth}, var(--scrollarea-scrollbar-size))`,
    },
    marginInlineEnd: `calc(${gutterWidth} * -1)`,
  },
  content: {
    paddingInlineEnd: "var(--popover-scroll-area-padding)",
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

export function PopoverScrollArea(rawProps: PopoverScrollAreaProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const [gutter, setGutter] = createSignal<number>();
  let area: HTMLDivElement | undefined;
  onSettled(() => {
    if (area !== undefined) setGutter(gutterOf(area));
  });
  const { root } = createParts("PopoverScrollArea", styles, props, {
    keep: ["children", "offsetScrollbars"],
    mod: () => ({ offsetContent: props.offsetScrollbars }),
    keptStyle: () => {
      const width = gutter();
      return width === undefined ? {} : { "--popover-scroll-area-gutter": `${width}px` };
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
