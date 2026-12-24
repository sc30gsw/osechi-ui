import * as stylex from "@stylexjs/stylex";
import { createEffect, createSignal, omit, onSettled, Show, untrack } from "solid-js";
import { createDirection } from "#/src/direction.tsx";
import type { GivenLook } from "#/src/joined-look.ts";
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
import { edgesHiding, extentsOf, positionOf, unscrolled } from "#/src/scroll-area-extents.ts";
import { goToThePress } from "#/src/scroll-area-track-press.ts";
import { ScrollAreaAutosize } from "#/src/ScrollAreaAutosize.tsx";
import { scrollAreaVariables } from "#/src/ScrollArea.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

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
    boxSizing: "border-box",
    height: "100%",
    maskComposite: {
      default: null,
      "[data-scroll-fade]": "intersect",
    },
    maskImage: {
      default: null,
      "[data-scroll-fade]":
        "var(--scrollarea-fade-top), var(--scrollarea-fade-bottom), var(--scrollarea-fade-left), var(--scrollarea-fade-right)",
    },
    overscrollBehavior: "var(--scrollarea-over-scroll-behavior)",
    paddingBottom: {
      default: null,
      [makesRoomBelow]: room,
    },
    paddingInlineEnd: {
      default: null,
      [`${makesRoomBeside}:not([data-vertical-scrollbar-position])`]: room,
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

function overscrollOf({ overscrollBehavior, scrollbars }: Given): string | undefined {
  if (!overscrollBehavior) return undefined;
  if (scrollbars === "x") return `${overscrollBehavior} auto`;
  return scrollbars === "y" ? `auto ${overscrollBehavior}` : overscrollBehavior;
}

function fadedAxes({ scrollFade, scrollbars }: Given): ScrollAreaAxis | "xy" | undefined {
  if (scrollFade !== true) return scrollFade || undefined;
  return scrollbars || undefined;
}

const axisOfTheBar = ({ "data-orientation": along }: GivenLook) => {
  const orientation = along === "horizontal" ? "horizontal" : "vertical";
  return { id: orientation, orientation } as const;
};

const bothBars = [
  () => ({ "data-orientation": "horizontal" }),
  () => ({ "data-orientation": "vertical" }),
];

const attribute = (present: boolean) => (present ? "" : undefined);

const nothingHidden: ScrollEdges = { start: false, end: false };

function sameEdges(one: AxisPair<ScrollEdges>, other: AxisPair<ScrollEdges>): boolean {
  return (["x", "y"] as const).every(
    (axis) => one[axis].start === other[axis].start && one[axis].end === other[axis].end,
  );
}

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
  const [scrollbarHovered, setScrollbarHovered] = createSignal(false);
  const extentsAfterATurn = (viewport: HTMLElement) => {
    const extents = extentsOf(viewport);
    if (extents.x.beginsAtEnd !== rightToLeft) {
      rightToLeft = extents.x.beginsAtEnd;
      lastEdges = { ...lastEdges, x: edgesAt(extents.x) };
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
    const start = props.startScrollPosition;
    if (start) scroller.scrollTo({ left: start.x ?? 0, top: start.y ?? 0 });
  });
  onSettled(() => behaviour.subscribe(measure));
  createEffect(() => props.dir ?? dir(), measure);
  const usedByThePointer = {
    ref: (scrollbar: HTMLDivElement) => scrollbar.addEventListener("pointerdown", goToThePress),
    onMouseEnter: () => setScrollbarHovered(true),
    onMouseLeave: () => setScrollbarHovered(false),
  };
  const viewportGiven = () => ({
    ...omit(props.viewportProps ?? {}, "children"),
    style: [
      {
        "overflow-x": props.scrollbars === "y" ? "hidden" : undefined,
        "overflow-y": props.scrollbars === "x" ? "hidden" : undefined,
      },
      props.viewportProps?.style,
    ],
  });
  const { root, part } = behaviour.bind(
    createParts(scrollAreaVariables, styles, props, {
      keep: [...scrollAreaKeys, "children"],
      variables: {
        "scrollarea-scrollbar-size": "scrollbarSize",
        "scrollarea-fade-size": "scrollFadeSize",
        "scrollarea-over-scroll-behavior": overscrollOf,
      },
    }),
    {
      root: { slot: "root", setsItself: ["position"] },
      viewport: {
        slot: "viewport",
        elements: [viewportGiven],
        own: {
          ref: (element: HTMLDivElement) => {
            scroller = element;
            props.viewportRef?.(element);
          },
          onScroll,
        },
      },
      content: { slot: "content" },
      scrollbar: {
        slot: "scrollbar",
        elements: bothBars,
        props: axisOfTheBar,
        own: usedByThePointer,
        setsItself: ["inset-inline-start", "inset-inline-end"],
      },
      thumb: { slot: "thumb", elements: bothBars, props: axisOfTheBar },
      corner: { slot: "corner", setsItself: ["inset-inline-end"] },
    },
  );
  const horizontalThumb = part("thumb", () => ({ "data-orientation": "horizontal" }));
  const verticalThumb = part("thumb", () => ({ "data-orientation": "vertical" }));
  const corner = part("corner");
  const has = (axis: ScrollAreaAxis) => props.scrollbars && props.scrollbars.includes(axis);
  const makesNoRoom = (axis: ScrollAreaAxis) => {
    const { start, end } = hidden()[axis];
    return props.offsetScrollbars === "present" && !start && !end;
  };
  const notDrawn = (axis: ScrollAreaAxis) => attribute(props.type === "never" || makesNoRoom(axis));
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
        <div
          {...part("scrollbar", () => ({ "data-orientation": "horizontal" }))}
          data-vertical-scrollbar-position={props.verticalScrollbarPosition}
          data-hidden={notDrawn("x")}
        >
          <div {...horizontalThumb} />
        </div>
      </Show>
      <Show when={has("y")}>
        <div
          {...part("scrollbar", () => ({ "data-orientation": "vertical" }))}
          data-vertical-scrollbar-position={props.verticalScrollbarPosition}
          data-hidden={notDrawn("y")}
        >
          <div {...verticalThumb} />
        </div>
      </Show>
      <Show when={props.scrollbars === "xy" && props.type !== "scroll"}>
        <div
          {...corner}
          data-vertical-scrollbar-position={props.verticalScrollbarPosition}
          data-hovered={attribute(scrollbarHovered())}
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

ScrollArea.extend = extend<ScrollAreaProps>;
ScrollArea.withProps = withProps(ScrollArea);
