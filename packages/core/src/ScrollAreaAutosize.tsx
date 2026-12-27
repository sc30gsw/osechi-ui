import { createMutationObserverTarget } from "@osechi/primitives";
import * as stylex from "@stylexjs/stylex";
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
  type ScrollAreaOwnProps,
  type ScrollAreaPart,
  scrollAreaParts,
} from "#/src/scroll-area-props.ts";
import { tellsOverflow } from "#/src/scroll-area-states.ts";
import { ScrollArea } from "#/src/ScrollArea.tsx";
import { stableClass } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
  },
});

export type ScrollAreaAutosizeProps = ElementProps<
  "div",
  typeof styles,
  ScrollAreaOwnProps & {
    /** Called with `true` once the content is taller than the area may grow, and with `false` once it fits again. */
    onOverflowChange?: (overflowing: boolean) => void;
  },
  ScrollAreaPart
>;

const defaults = defaultsOf<ScrollAreaAutosizeProps>("ScrollAreaAutosize")({});

const overflowing = "data-overflow-y";

export function ScrollAreaAutosize(rawProps: ScrollAreaAutosizeProps) {
  const props = withDefaults(defaults, rawProps);
  const [viewport, setViewport] = createSignal<HTMLDivElement>();
  let told = false;
  const tell = () => {
    const overflows = untrack(viewport)?.hasAttribute(overflowing) === true;
    if (!tellsOverflow(told, overflows)) return;
    told = overflows;
    untrack(() => props.onOverflowChange)?.(overflows);
  };
  onSettled(tell);
  createMutationObserverTarget(tell, { attributeFilter: [overflowing] }, viewport);
  const { root } = createParts("ScrollAreaAutosize", styles, props, {
    keep: ["children", "onOverflowChange", "viewportRef"],
    mod: () => ({ autosize: true }),
    wraps: scrollAreaParts,
  });
  return (
    <ScrollArea
      {...root}
      viewportRef={(element) => {
        setViewport(element);
        props.viewportRef?.(element);
      }}
    >
      {props.children}
    </ScrollArea>
  );
}

ScrollAreaAutosize.classes = {
  root: stableClass("ScrollAreaAutosize", "root"),
  viewport: stableClass("ScrollAreaAutosize", "viewport"),
  content: stableClass("ScrollAreaAutosize", "content"),
  scrollbar: stableClass("ScrollAreaAutosize", "scrollbar"),
  thumb: stableClass("ScrollAreaAutosize", "thumb"),
  corner: stableClass("ScrollAreaAutosize", "corner"),
};

ScrollAreaAutosize.extend = extend<ScrollAreaAutosizeProps>;
ScrollAreaAutosize.withProps = withProps(ScrollAreaAutosize);
