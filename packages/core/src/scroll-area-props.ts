import type { JSX } from "@solidjs/web";
import type { InputDivProps } from "#/src/input-field-props.ts";
import type { scrollAreaVariables } from "#/src/ScrollArea.variables.ts";
import type { VariableProp } from "#/src/style-props.ts";

/** @public */
export type ScrollAreaAxis = "x" | "y";

/** @public */
export type ScrollAreaPosition = { x: number; y: number };

export const scrollAreaParts = ["viewport", "content", "scrollbar", "thumb", "corner"] as const;

export type ScrollAreaPart = (typeof scrollAreaParts)[number];

export type ScrollAreaOwnProps = {
  /** The width of the vertical scrollbar and the height of the horizontal one. A number is in pixels and is written in rem. */
  scrollbarSize?: VariableProp<typeof scrollAreaVariables, "scrollarea-scrollbar-size">;
  /** When the scrollbars show: `hover` while the pointer is over the area or it scrolls, `scroll` while it scrolls, `auto` whenever the content overflows, `always` even when it does not, and `never`. */
  type?: "auto" | "always" | "scroll" | "hover" | "never";
  /** Milliseconds a scrollbar stays once nothing asks for it, with `hover` and `scroll`. */
  scrollHideDelay?: number;
  /** The axes that have a scrollbar. An axis left out does not scroll, but `false` leaves both axes scrolling with no scrollbar. */
  scrollbars?: ScrollAreaAxis | "xy" | false;
  /** Pads the content so that it is never under a scrollbar: on both axes, on one, or with `present` on each axis only while the content overflows it. */
  offsetScrollbars?: boolean | ScrollAreaAxis | "present";
  /** Fades the content out at each edge that hides more of it, on every axis of `scrollbars` or on one axis. */
  scrollFade?: boolean | ScrollAreaAxis;
  /** The length of the fade. A number is in pixels and is written in rem. */
  scrollFadeSize?: VariableProp<typeof scrollAreaVariables, "scrollarea-fade-size">;
  /** Receives the element that scrolls. */
  viewportRef?: (element: HTMLDivElement) => void;
  /** The props of the element that scrolls. `attributes.viewport` sits over its attributes. Its `class` joins the viewport's, and its `style` sits over `styles.viewport`. */
  viewportProps?: InputDivProps;
  /** Called with the viewport's `scrollLeft` and `scrollTop` each time it scrolls. */
  onScrollPositionChange?: (position: ScrollAreaPosition) => void;
  /** Called once each time a scroll arrives at the bottom. */
  onBottomReached?: () => void;
  /** Called once each time a scroll arrives at the top. */
  onTopReached?: () => void;
  /** Called once each time a scroll arrives at the left edge, in either direction of text. */
  onLeftReached?: () => void;
  /** Called once each time a scroll arrives at the right edge, in either direction of text. */
  onRightReached?: () => void;
  /** The `overscroll-behavior` of the viewport, on the axis of `scrollbars` alone when it names one. */
  overscrollBehavior?: JSX.CSSProperties["overscroll-behavior"];
  /** Where the viewport is scrolled to when it goes on the page. */
  startScrollPosition?: Partial<ScrollAreaPosition>;
  /** Keeps the vertical scrollbar on this side in either direction of text; otherwise it is at the end of a line. */
  verticalScrollbarPosition?: "left" | "right";
};

export type ScrollAreaAutosizeOwnProps = ScrollAreaOwnProps & {
  /** Called with `true` once the content is taller than the area may grow, and with `false` once it fits again. */
  onOverflowChange?: (overflowing: boolean) => void;
};

export const scrollAreaKeys = [
  "type",
  "scrollHideDelay",
  "scrollbars",
  "offsetScrollbars",
  "scrollFade",
  "viewportRef",
  "viewportProps",
  "onScrollPositionChange",
  "onBottomReached",
  "onTopReached",
  "onLeftReached",
  "onRightReached",
  "overscrollBehavior",
  "startScrollPosition",
  "verticalScrollbarPosition",
] as const satisfies readonly (keyof ScrollAreaOwnProps)[];
