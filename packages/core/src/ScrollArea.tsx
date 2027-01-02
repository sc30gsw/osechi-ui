import * as stylex from "@stylexjs/stylex";
import { createEffect, createSignal, omit, onSettled, Show, untrack } from "solid-js";
import { createDirection } from "#/src/direction.tsx";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { createBehaviour, scrollArea } from "#/src/headless.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import {
  type ScrollAreaAxis,
  type ScrollAreaOwnProps,
  scrollAreaKeys,
} from "#/src/scroll-area-props.ts";
import {
  type AxisPair,
  edgesAt,
  edgesReached,
  edgesStillHeld,
  type ScrollEdges,
} from "#/src/scroll-area-states.ts";
import {
  atRest,
  edgesHiding,
  extentsOf,
  positionOf,
  unscrolled,
} from "#/src/scroll-area-extents.ts";
import { ScrollAreaBar } from "#/src/scroll-area-bar.tsx";
import { ScrollAreaAutosize } from "#/src/ScrollAreaAutosize.tsx";
import { scrollAreaVariables } from "#/src/ScrollArea.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const vertical = '[data-orientation="vertical"]';
const horizontal = '[data-orientation="horizontal"]';
const pinnedLeft = '[data-vertical-scrollbar-position="left"]';
const pinnedRight = '[data-vertical-scrollbar-position="right"]';
const makesRoomBeside =
  ':is([data-scrollbars="xy"], [data-scrollbars="y"]):is([data-offset-scrollbars="xy"], [data-offset-scrollbars="y"], [data-offset-scrollbars="present"]):not([data-vertical-hidden])';
const makesRoomBelow =
  ':is([data-scrollbars="xy"], [data-scrollbars="x"]):is([data-offset-scrollbars="xy"], [data-offset-scrollbars="x"], [data-offset-scrollbars="present"]):not([data-horizontal-hidden])';
const unpinned = ":not([data-vertical-scrollbar-position])";
const cornerWidth = "var(--scroll-area-corner-width, 0px)";
const room = "var(--scrollarea-offset-size, var(--scrollarea-scrollbar-size))";
const opaque = "linear-gradient(black, black)";
const fadeTowards = (side: "top" | "bottom" | "left" | "right") =>
  `linear-gradient(to ${side}, black calc(100% - var(--scrollarea-fade-size)), transparent)`;

const styles = stylex.create({
  root: {
    "--scrollarea-fade-size": "2rem",
    "--scrollarea-over-scroll-behavior": "auto",
    "--scrollarea-scrollbar-size": "0.75rem",
    boxSizing: "border-box",
    overflow: "hidden",
    position: "relative",
    "::after": {
      borderRadius: "inherit",
      content: '""',
      inset: 0,
      outlineColor: focusRing.color,
      outlineOffset: focusRing.inside,
      outlineStyle: {
        default: "none",
        ":has(> :focus-visible)": "solid",
      },
      outlineWidth: focusRing.width,
      pointerEvents: "none",
      position: "absolute",
    },
  },
  viewport: {
    "--scrollarea-fade-bottom": {
      default: opaque,
      "[data-fade-bottom]": fadeTowards("bottom"),
    },
    "--scrollarea-fade-left": {
      default: opaque,
      "[data-fade-left]": fadeTowards("left"),
    },
    "--scrollarea-fade-right": {
      default: opaque,
      "[data-fade-right]": fadeTowards("right"),
    },
    "--scrollarea-fade-top": {
      default: opaque,
      "[data-fade-top]": fadeTowards("top"),
    },
    "--scrollarea-room-after": {
      default: "0px",
      [`${makesRoomBeside}:not([data-vertical-scrollbar-position])`]: room,
    },
    "--scrollarea-room-below": { default: "0px", [makesRoomBelow]: room },
    "--scrollarea-scrollbar-z-index": "initial",
    boxSizing: "border-box",
    height: "100%",
    isolation: {
      default: null,
      ":focus-visible": "isolate",
    },
    maskComposite: {
      default: null,
      "[data-scroll-fade]": "intersect",
    },
    maskImage: {
      default: null,
      "[data-scroll-fade]":
        "var(--scrollarea-fade-top), var(--scrollarea-fade-bottom), var(--scrollarea-fade-left), var(--scrollarea-fade-right)",
    },
    outlineStyle: "none",
    overscrollBehavior: "var(--scrollarea-over-scroll-behavior, auto)",
    paddingBottom: {
      default: null,
      [makesRoomBelow]: "var(--scrollarea-room-below)",
    },
    paddingInlineEnd: {
      default: null,
      [`${makesRoomBeside}:not([data-vertical-scrollbar-position])`]:
        "var(--scrollarea-room-after)",
    },
    paddingLeft: {
      default: null,
      [`${makesRoomBeside}${pinnedLeft}`]: room,
    },
    paddingRight: {
      default: null,
      [`${makesRoomBeside}${pinnedRight}`]: room,
    },
    scrollbarWidth: "none",
    width: "100%",
  },
  content: {
    boxSizing: "border-box",
    minWidth: "100%",
  },
  scrollbar: {
    boxSizing: "border-box",
    display: {
      default: "flex",
      "[data-hidden]": "none",
    },
    flexDirection: {
      default: "row",
      [horizontal]: "column",
    },
    height: {
      default: null,
      [horizontal]: "var(--scrollarea-scrollbar-size)",
    },
    insetInlineEnd: {
      default: null,
      [`${horizontal}${unpinned}`]: cornerWidth,
      [`${vertical}${unpinned}`]: 0,
    },
    insetInlineStart: {
      default: null,
      [`${horizontal}${unpinned}`]: 0,
    },
    left: {
      default: null,
      [`${horizontal}${pinnedLeft}`]: cornerWidth,
      [`${horizontal}${pinnedRight}`]: 0,
      [`${vertical}${pinnedLeft}`]: 0,
    },
    opacity: {
      default: 0,
      "[data-visible]": 1,
    },
    padding: "calc(var(--scrollarea-scrollbar-size) / 5)",
    right: {
      default: null,
      [`${horizontal}${pinnedLeft}`]: 0,
      [`${horizontal}${pinnedRight}`]: cornerWidth,
      [`${vertical}${pinnedRight}`]: 0,
    },
    transitionDuration: "150ms",
    transitionProperty: {
      default: "opacity",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    width: {
      default: null,
      [vertical]: "var(--scrollarea-scrollbar-size)",
    },
    zIndex: "var(--scrollarea-scrollbar-z-index, auto)",
  },
  thumb: {
    backgroundColor: `color-mix(in oklch, ${tokens["--osechi-color-text"]} 15%, transparent)`,
    borderRadius: "var(--scrollarea-scrollbar-size)",
    flexGrow: 1,
  },
  corner: {
    display: {
      default: null,
      "[data-hidden]": "none",
    },
    insetInlineEnd: {
      default: null,
      [unpinned]: 0,
    },
    left: {
      default: null,
      [pinnedLeft]: 0,
    },
    right: {
      default: null,
      [pinnedRight]: 0,
    },
  },
});

export type ScrollAreaProps = ElementProps<"div", typeof styles, ScrollAreaOwnProps>;

const defaults = defaultsOf<ScrollAreaProps>(scrollAreaVariables)({
  scrollHideDelay: 1000,
  type: "hover",
  scrollbars: "xy",
});

type Given = Pick<ScrollAreaProps, "overscrollBehavior" | "scrollbars" | "scrollFade">;

function overscrollOf(props: Given): string | undefined {
  if (!props.overscrollBehavior) return undefined;
  if (props.scrollbars === "x") return `${props.overscrollBehavior} auto`;
  return props.scrollbars === "y" ? `auto ${props.overscrollBehavior}` : props.overscrollBehavior;
}

function fadedAxes({ scrollFade, scrollbars }: Given): ScrollAreaAxis | "xy" | undefined {
  if (scrollFade !== true) return scrollFade || undefined;
  return scrollbars || undefined;
}

function overflowOf(scrollbars: ScrollAreaProps["scrollbars"]): string {
  if (scrollbars === "x") return "auto hidden";
  return scrollbars === "y" ? "hidden auto" : "auto";
}

const attribute = (present: boolean) => (present ? "" : undefined);

const nothingHidden: ScrollEdges = { start: false, end: false };

function sameEdges(one: AxisPair<ScrollEdges>, other: AxisPair<ScrollEdges>): boolean {
  return (["x", "y"] as const).every(
    (axis) => one[axis].start === other[axis].start && one[axis].end === other[axis].end,
  );
}

const rootVariables = rootVariablesOf(scrollAreaVariables, defaults, {
  variables: {
    "scrollarea-scrollbar-size": "scrollbarSize",
    "scrollarea-fade-size": "scrollFadeSize",
    "scrollarea-over-scroll-behavior": overscrollOf,
  },
});

export function ScrollArea(rawProps: ScrollAreaProps) {
  const props = withDefaults(defaults, rawProps);
  const { dir } = createDirection();
  const behaviour = createBehaviour(scrollArea, () => ({
    type: props.type === "never" ? "always" : props.type,
    scrollHideDelay: props.scrollHideDelay,
  }));
  let scroller: HTMLDivElement | undefined;
  let rightToLeft = false;
  let lastEdges = unscrolled(rightToLeft);
  const [hidden, setHidden] = createSignal<AxisPair<ScrollEdges>>(
    { x: nothingHidden, y: nothingHidden },
    { equals: sameEdges, ownedWrite: true },
  );
  const [hoveredAxis, setHoveredAxis] = createSignal<ScrollAreaAxis>();
  const isHovered = () => Boolean(hoveredAxis());
  const extentsAfterATurn = (viewport: HTMLElement) => {
    const extents = extentsOf(viewport);
    if (extents.x.beginsAtEnd !== rightToLeft) {
      rightToLeft = extents.x.beginsAtEnd;
      lastEdges = { ...lastEdges, x: edgesAt(atRest(extents.x)) };
    }
    return extents;
  };
  const measure = () => {
    if (scroller === undefined) return;
    const { x, y } = extentsAfterATurn(scroller);
    lastEdges = {
      x: edgesStillHeld(lastEdges.x, edgesAt(x)),
      y: edgesStillHeld(lastEdges.y, edgesAt(y)),
    };
    setHidden({ x: edgesHiding(x), y: edgesHiding(y) });
  };
  const onScroll = ({ currentTarget }: { readonly currentTarget: HTMLElement }) => {
    const { x, y } = extentsAfterATurn(currentTarget);
    const edges = { x: edgesAt(x), y: edgesAt(y) };
    const across = edgesReached(lastEdges.x, edges.x);
    const down = edgesReached(lastEdges.y, edges.y);
    lastEdges = edges;
    measure();
    untrack(() => {
      props.onScrollPositionChange?.(positionOf(currentTarget));
      if (down.end) props.onBottomReached?.();
      if (down.start) props.onTopReached?.();
      if (across.end) props.onRightReached?.();
      if (across.start) props.onLeftReached?.();
    });
  };
  onSettled(() => {
    if (scroller === undefined) return;
    rightToLeft = extentsOf(scroller).x.beginsAtEnd;
    lastEdges = unscrolled(rightToLeft);
  });
  let isPlaced = false;
  createEffect(
    () => {
      const start = props.startScrollPosition;
      return start && { left: start.x ?? 0, top: start.y ?? 0 };
    },
    (start) => {
      if (start && !isPlaced) scroller?.scrollTo(start);
      isPlaced = true;
    },
  );
  onSettled(() => behaviour.subscribe(measure));
  createEffect(() => props.dir ?? dir(), measure);
  const { root, part } = behaviour.bind(
    createParts(scrollAreaVariables, styles, props, {
      keep: [...scrollAreaKeys, "children"],
      ...rootVariables,
    }),
    {
      root: {
        slot: "root",
        sdkStyle: (written) => (props.unstyled ? written : omit(written, "position")),
      },
      viewport: {
        slot: "viewport",
        given: () => props.viewportProps,
        sdkStyle: (written) => ({ ...written, overflow: overflowOf(props.scrollbars) }),
        own: {
          ref: (element: HTMLDivElement) => {
            scroller = element;
            props.viewportRef?.(element);
          },
          onScroll,
        },
      },
      content: { slot: "content" },
      corner: {
        slot: "corner",
        sdkStyle: (written) => (props.unstyled ? written : omit(written, "inset-inline-end")),
      },
    },
  );
  const corner = part("corner");
  const has = (axis: ScrollAreaAxis) => props.scrollbars && props.scrollbars.includes(axis);
  const makesNoRoom = (axis: ScrollAreaAxis) => {
    const { start, end } = hidden()[axis];
    return props.offsetScrollbars === "present" && !start && !end;
  };
  const notDrawn = (axis: ScrollAreaAxis) => attribute(props.type === "never" || makesNoRoom(axis));
  const hovers = (axis: ScrollAreaAxis) => (hovered: boolean) => {
    setHoveredAxis((current) => {
      if (hovered) return axis;
      return current === axis ? undefined : current;
    });
  };
  const fades = (axis: ScrollAreaAxis, edge: keyof ScrollEdges) =>
    attribute(fadedAxes(props)?.includes(axis) === true && hidden()[axis][edge]);
  return (
    <div {...root}>
      <div
        {...part("viewport")}
        data-scrollarea-viewport=""
        data-scrollbars={props.scrollbars || undefined}
        data-offset-scrollbars={
          props.offsetScrollbars === true ? "xy" : props.offsetScrollbars || undefined
        }
        data-vertical-scrollbar-position={props.verticalScrollbarPosition}
        data-horizontal-hidden={attribute(makesNoRoom("x"))}
        data-vertical-hidden={attribute(makesNoRoom("y"))}
        data-scroll-fade={fadedAxes(props)}
        data-fade-top={fades("y", "start")}
        data-fade-bottom={fades("y", "end")}
        data-fade-left={fades("x", "start")}
        data-fade-right={fades("x", "end")}
      >
        <div {...part("content")}>{props.children}</div>
      </div>
      <Show when={has("x")}>
        <ScrollAreaBar
          orientation="horizontal"
          behaviour={behaviour}
          part={part}
          unstyled={props.unstyled}
          position={props.verticalScrollbarPosition}
          hidden={notDrawn("x")}
          onHover={hovers("x")}
        />
      </Show>
      <Show when={has("y")}>
        <ScrollAreaBar
          orientation="vertical"
          behaviour={behaviour}
          part={part}
          unstyled={props.unstyled}
          position={props.verticalScrollbarPosition}
          hidden={notDrawn("y")}
          onHover={hovers("y")}
        />
      </Show>
      <Show when={props.scrollbars === "xy" && props.type !== "scroll"}>
        <div
          {...corner}
          data-vertical-scrollbar-position={props.verticalScrollbarPosition}
          data-hovered={attribute(isHovered())}
          data-hidden={attribute(props.type === "never")}
        />
      </Show>
    </div>
  );
}

ScrollArea.Autosize = ScrollAreaAutosize;

ScrollArea.classes = {
  root: stableClass("ScrollArea", "root"),
  viewport: stableClass("ScrollArea", "viewport"),
  content: stableClass("ScrollArea", "content"),
  scrollbar: stableClass("ScrollArea", "scrollbar"),
  thumb: stableClass("ScrollArea", "thumb"),
  corner: stableClass("ScrollArea", "corner"),
};

ScrollArea.varsResolver = varsResolverOf(scrollAreaVariables, defaults, rootVariables);
ScrollArea.extend = extend<ScrollAreaProps>;
ScrollArea.withProps = withProps(ScrollArea);
