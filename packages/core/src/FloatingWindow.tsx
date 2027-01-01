import { createFloatingWindow, createResizeObserver } from "@osechi/primitives";
import * as stylex from "@stylexjs/stylex";
import { isServer, type JSX, type ValidComponent } from "@solidjs/web";
import { createSignal, flush, runWithOwner, untrack } from "solid-js";
import { FloatingWindowContext, resizeHandleSelector } from "#/src/floating-window-context.ts";
import {
  type FloatingWindowEdges,
  type FloatingWindowPosition,
  inPixels,
  roomInTheViewport,
  sizeOf,
  styleOfEdges,
} from "#/src/floating-window-place.ts";
import {
  type FloatingWindowDimensions,
  type FloatingWindowSide,
  type FloatingWindowSize,
  initialSize,
  limitsOf,
  sizeAllowed,
} from "#/src/floating-window-size.ts";
import { floatingWindowVariables } from "#/src/FloatingWindow.variables.ts";
import { FloatingWindowResizeHandle } from "#/src/FloatingWindowResizeHandle.tsx";
import { OptionalPortal } from "#/src/optional-portal.tsx";
import { Paper } from "#/src/Paper.tsx";
import type { paperVariables } from "#/src/Paper.variables.ts";
import {
  componentOf,
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import type { PortalProps } from "#/src/portal.tsx";
import { stableClass } from "#/src/stable-class.ts";
import type { ScaleKey, VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const overThePaper = "[data-floating-window]";
const draggable = "[data-draggable]";

const styles = stylex.create({
  root: {
    "--floating-window-height": "auto",
    "--floating-window-max-height": "none",
    "--floating-window-max-width": "none",
    "--floating-window-min-height": "auto",
    "--floating-window-min-width": "auto",
    "--floating-window-width": "auto",
    "--floating-window-z-index": "400",
    backgroundColor: { default: null, [overThePaper]: tokens["--osechi-color-overlay"] },
    borderStyle: {
      default: null,
      [overThePaper]: { default: null, "@media (forced-colors: active)": "solid" },
    },
    boxShadow: {
      default: null,
      [overThePaper]: `var(--paper-shadow, ${tokens["--osechi-shadow-md"]})`,
    },
    cursor: { default: null, [draggable]: "grab", "[data-dragging]": "grabbing" },
    height: "var(--floating-window-height)",
    maxHeight: "var(--floating-window-max-height)",
    maxWidth: "var(--floating-window-max-width)",
    minHeight: "var(--floating-window-min-height)",
    minWidth: "var(--floating-window-min-width)",
    paddingTop: { default: null, [draggable]: "1rem" },
    position: "fixed",
    width: "var(--floating-window-width)",
    zIndex: "var(--floating-window-z-index)",
    "::before": {
      backgroundColor: {
        default: tokens["--osechi-color-muted"],
        "@media (forced-colors: active)": "CanvasText",
      },
      borderRadius: "0.125rem",
      content: { default: null, [draggable]: '""' },
      height: "0.25rem",
      insetInline: 0,
      marginInline: "auto",
      pointerEvents: "none",
      position: "absolute",
      top: "0.375rem",
      width: { default: "2rem", "[data-dragging]": "3rem" },
    },
  },
});

export type FloatingWindowProps<T extends ValidComponent = "div"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** Whether a press can drag the window and the arrow keys move it. `true` unless given. The window is in the tab order while it is on. A resize handle works without it. */
    enabled?: boolean;
    /** Keeps the window inside the viewport while it moves, and a resize handle from making it larger than the room there is. `true` unless given. */
    constrainToViewport?: boolean;
    /** How far the window stays from the edges of the viewport, in pixels, with `constrainToViewport`. 0 unless given. */
    constrainOffset?: number;
    /** A CSS selector of the parts inside the window that drag it. The whole window unless given, which then shows a small bar at its top. The content starts below the bar unless `p` or `pt` is given. Give these parts a look that says they can be dragged. */
    dragHandleSelector?: string;
    /** A CSS selector of the parts that do not drag it, such as `"button"`. A resize handle never does. */
    excludeDragHandleSelector?: string;
    /** The one axis that a drag and the arrow keys move the window along. Both unless given. */
    axis?: "x" | "y";
    /** Where the window starts, in pixels from the edges of the viewport. The place its own styles give it unless given. A later change does not move it. */
    initialPosition?: FloatingWindowEdges;
    /** Called with the position when the window is first placed, on each move of a drag, at each arrow key and `setPosition`, and when the window has to move to stay inside the viewport. */
    onPositionChange?: (position: FloatingWindowPosition) => void;
    /** Called when a drag starts, and not for an arrow key. */
    onDragStart?: () => void;
    /** Called when a drag ends, also when the window leaves the page. An arrow key does not call it. */
    onDragEnd?: () => void;
    /** Given the function that moves the window, once, in the browser. An edge that a call leaves out keeps its place. A call before the window is on the page for the first time waits until it is. */
    setPositionRef?: (setPosition: (position: FloatingWindowEdges) => void) => void;
    /** Renders the window in a `Portal`, `true` unless given. The server writes nothing of it, and the browser adds it once the page runs. `false` renders it where it is written, also on the server. */
    withinPortal?: boolean;
    /** The props of the `Portal` that the window renders in while `withinPortal` is on. */
    portalProps?: Omit<PortalProps, "children">;
    /** `--floating-window-z-index` on the root, 400 unless given. */
    zIndex?: VariableProp<
      typeof floatingWindowVariables,
      "floating-window-z-index",
      number | string
    >;
    /** The size of the window at the start and its limits, in pixels. `FloatingWindow.ResizeHandle` changes the width when one of the three of the width is given, and the height likewise. */
    dimensions?: FloatingWindowDimensions;
    /** Called with the size of the window at each move and each key of a resize handle. */
    onSizeChange?: (size: FloatingWindowSize) => void;
    /** Called when a press on a resize handle starts a resize, and not for a key. */
    onResizeStart?: () => void;
    /** Called when a resize by a press ends, also when the handle leaves the page. Not for a key. */
    onResizeEnd?: () => void;
    /** A key of the `shadow` scale or any CSS `box-shadow`. The shadow of the other floating layers unless given. */
    shadow?: VariableProp<
      typeof paperVariables,
      "paper-shadow",
      ScaleKey<"shadow"> | (string & {})
    >;
    /** The theme's `defaultRadius` unless given, and the `3xl` radius up to 2rem when the theme has none. */
    radius?: VariableProp<typeof paperVariables, "paper-radius">;
    /** Draws a border of one pixel around the window. */
    withBorder?: boolean;
  }
>;

const defaults = defaultsOf<FloatingWindowProps>(floatingWindowVariables)({
  component: "div",
  constrainOffset: 0,
  constrainToViewport: true,
  enabled: true,
  withinPortal: true,
});

export function FloatingWindow<T extends ValidComponent = "div">(
  props: FloatingWindowProps<T>,
): JSX.Element;
export function FloatingWindow(props: FloatingWindowProps): JSX.Element;
export function FloatingWindow(rawProps: FloatingWindowProps) {
  const props = withDefaults(defaults, rawProps);
  const held: { root?: HTMLElement } = {};
  const [resized, setResized] = createSignal<Partial<FloatingWindowSize>>({});
  const [watchSize, shownSize] = createResizeObserver<HTMLElement>({ box: "border-box" });
  const place = createFloatingWindow<HTMLElement>({
    initialPosition: () => ({ ...props.initialPosition }),
    constrainToViewport: () => props.constrainToViewport,
    constrainOffset: () => props.constrainOffset,
    enabled: () => props.enabled,
    dragHandleSelector: () => props.dragHandleSelector,
    excludeDragHandleSelector: () =>
      [props.excludeDragHandleSelector, resizeHandleSelector].filter(Boolean).join(", "),
    axis: () => props.axis,
    onPositionChange: (position) => props.onPositionChange?.(position),
    onDragStart: () => props.onDragStart?.(),
    onDragEnd: () => props.onDragEnd?.(),
  });
  const limits = (side: FloatingWindowSide) => limitsOf(props.dimensions, side);
  const { root } = createParts(floatingWindowVariables, styles, props, {
    keep: [
      "axis",
      "children",
      "constrainOffset",
      "constrainToViewport",
      "dimensions",
      "dragHandleSelector",
      "enabled",
      "excludeDragHandleSelector",
      "initialPosition",
      "onDragEnd",
      "onDragStart",
      "onPositionChange",
      "onResizeEnd",
      "onResizeStart",
      "onSizeChange",
      "portalProps",
      "setPositionRef",
      "withinPortal",
    ],
    variables: {
      "floating-window-z-index": "zIndex",
      "floating-window-width": () => inPixels(initialSize(limits("width"))),
      "floating-window-height": () => inPixels(initialSize(limits("height"))),
      "floating-window-min-width": () => inPixels(limits("width").min),
      "floating-window-max-width": () => inPixels(limits("width").max),
      "floating-window-min-height": () => inPixels(limits("height").min),
      "floating-window-max-height": () => inPixels(limits("height").max),
    },
    mod: () => ({
      floatingWindow: true,
      draggable: props.enabled && !props.dragHandleSelector,
      dragging: place.isDragging(),
    }),
    fallback: { role: () => (componentOf(props) === "div" ? "group" : undefined) },
    keptStyle: () => ({ "box-sizing": "border-box" }),
    winningStyle: () => {
      const { width, height } = resized();
      const placed = place.style();
      return {
        ...(placed.left === undefined ? styleOfEdges(props.initialPosition) : placed),
        ...(width === undefined ? {} : { width: inPixels(width) }),
        ...(height === undefined ? {} : { height: inPixels(height) }),
      };
    },
    wraps: [],
  });
  const measure = () => sizeOf(held.root);
  const roomFor = (element: HTMLElement): FloatingWindowSize =>
    props.constrainToViewport
      ? roomInTheViewport(element, props.constrainOffset)
      : { width: Infinity, height: Infinity };
  const resizeTo = (asked: Partial<FloatingWindowSize>) => {
    if (held.root === undefined) return;
    const allowed = sizeAllowed(asked, props.dimensions, roomFor(held.root));
    setResized((before) => ({ ...before, ...allowed }));
    flush();
    props.onSizeChange?.(measure());
  };
  const givesSetPosition = untrack(() => props.setPositionRef);
  if (!isServer) runWithOwner(null, () => givesSetPosition?.(place.setPosition));
  return (
    <OptionalPortal {...props.portalProps} withinPortal={props.withinPortal}>
      <Paper
        {...root}
        component={props.component}
        renderRoot={props.renderRoot}
        size={props.size}
        variant={props.variant}
        tabindex={props.tabindex ?? (props.enabled ? 0 : undefined)}
        ref={[
          (element: HTMLElement) => (held.root = element),
          place.ref,
          watchSize,
          untrack(() => root.ref) ?? [],
        ]}
      >
        <FloatingWindowContext
          value={{
            dimensions: () => props.dimensions,
            shownSize,
            measure,
            resizeTo,
            tellResizeStart: () => props.onResizeStart?.(),
            tellResizeEnd: () => props.onResizeEnd?.(),
          }}
        >
          {props.children}
        </FloatingWindowContext>
      </Paper>
    </OptionalPortal>
  );
}

FloatingWindow.ResizeHandle = FloatingWindowResizeHandle;

FloatingWindow.classes = { root: stableClass("FloatingWindow", "root") };
FloatingWindow.extend = extend<FloatingWindowProps>;
const generic: <T extends ValidComponent = "div">(props: FloatingWindowProps<T>) => JSX.Element =
  FloatingWindow;
FloatingWindow.withProps = withProps(generic);
