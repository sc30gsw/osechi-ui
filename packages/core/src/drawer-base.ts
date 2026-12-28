import type { JSX, ValidComponent } from "@solidjs/web";
import { createMemo, untrack } from "solid-js";
import { axisOf, type Edge, opposite } from "#/src/drawer-gesture-target.ts";
import type { DrawerSnapPoint } from "#/src/drawer-snap-points.ts";
import { type BelowWidth, createBelowWidth } from "#/src/create-below-width.ts";
import { createDrawerSwipe } from "#/src/create-drawer-swipe.ts";
import type { WithDefaults } from "#/src/defaults.ts";
import { createDirection } from "#/src/direction.tsx";
import type { drawerRootVariables } from "#/src/DrawerRoot.variables.ts";
import { everyKeyOf } from "#/src/every-key.ts";
import type { DrawerTransitionProps } from "#/src/drawer-motion.ts";
import type { ModalTransitionStyles } from "#/src/modal-motion.ts";
import { createModalBase, modalRootDefaults, type ModalRootOwnProps } from "#/src/modal-base.ts";
import { scaled } from "#/src/scale.ts";
import type { ScaleKey, ScaleValue, VariableProp } from "#/src/style-props.ts";

export const drawerParts = [
  "overlay",
  "content",
  "handle",
  "viewport",
  "header",
  "title",
  "close",
  "body",
  "footer",
] as const;

export type DrawerPart = (typeof drawerParts)[number];

type SharedWithModal = Omit<
  ModalRootOwnProps,
  | "onClose"
  | "closeOnEscape"
  | "scrollAreaComponent"
  | "transitionProps"
  | "stackId"
  | "centered"
  | "yOffset"
  | "xOffset"
  | "size"
  | "radius"
  | "padding"
  | "shadow"
  | "zIndex"
  | "fullScreen"
>;

export type DrawerRootOwnProps = SharedWithModal & {
  /** Called when the user closes the Drawer: by Escape, a press outside it, its close button or a pull to its side. A change the app makes to `opened` does not call it. */
  onClose?: () => void;
  /** On unless `false`: Escape asks to close the Drawer. With `trapFocus` false it does so only while focus is inside the Drawer. An Escape pressed on an element with `data-osechi-stop-propagation="true"` never does. */
  closeOnEscape?: boolean;
  /** A component around what the content holds, such as a scroll area. It is given the children and a `style`: the `height` of the Drawer, or with `size="auto"` the `max-height` it can show and a flex column, so that what scrolls in it can shrink. So it scrolls in place of the content. */
  scrollAreaComponent?: ValidComponent;
  /** How the content and the overlay enter and leave: the content takes the transition, and the overlay fades with its timing. Unless given, the content slides from its side in 250 milliseconds and back in 200, and the overlay fades with it. The dialog stays on the page until its exit transition has run. */
  transitionProps?: DrawerTransitionProps;
  /** The side of the page that the Drawer comes from, `left` unless given. Under a right-to-left `DirectionProvider` `left` is the right side and `right` the left one. */
  position?: Edge;
  /** How far the Drawer reaches into the page, `--drawer-size`: its width at `left` and `right`, its height at `top` and `bottom`. A key of the `drawer-size` scale (`md` unless given), `auto` to fit what it holds, a number of pixels or any CSS length. */
  size?: VariableProp<
    typeof drawerRootVariables,
    "drawer-size",
    ScaleValue<"drawer-size"> | "auto"
  >;
  /** The space between the Drawer and the sides of the page, `--drawer-offset`: a number of pixels or any CSS length, none unless given. */
  offset?: VariableProp<typeof drawerRootVariables, "drawer-offset">;
  /** All of the Drawer's corners, `--drawer-radius`: a key of the `radius` scale, a number of pixels or any CSS length. Unless given, a Drawer at the top or the bottom rounds the two corners that point into the page by the `2xl` radius, up to 2rem, and one at a side is square. */
  radius?: VariableProp<typeof drawerRootVariables, "drawer-radius">;
  /** The padding of the header, the body and the footer, `--mb-padding`: a key of the `spacing` scale, a number of pixels or any CSS length, 1.5 times the theme's `md` spacing unless given. */
  padding?: VariableProp<typeof drawerRootVariables, "mb-padding">;
  /** The content's shadow, `--mb-shadow`: a key of the `shadow` scale or any CSS box-shadow, the `md` shadow unless given. */
  shadow?: VariableProp<
    typeof drawerRootVariables,
    "mb-shadow",
    ScaleKey<"shadow"> | (string & {})
  >;
  /** `--mb-z-index` on the root and `--overlay-z-index` on the overlay, 200 unless given. The content and the overlay are in the top layer, which stacks them over the page in the order they opened whatever their z-index, so it changes nothing a user sees. */
  zIndex?: VariableProp<typeof drawerRootVariables, "mb-z-index", number | string>;
  /** The Drawer covers the page, with square corners and `data-full-screen` on the root and the content; `size`, `offset` and `radius` then do nothing. A Drawer with `snapPoints` ignores it. */
  fullScreen?: boolean;
  /** The width of the page under which the Drawer is as with `fullScreen`: the name of a breakpoint of the theme, a number of pixels or any CSS length. The server knows no width, so it writes the Drawer of a wide page. */
  fullScreenBelow?: BelowWidth;
  /** On unless `false`: the header stays in view while the body scrolls. */
  stickyHeader?: boolean;
  /** On unless `false`: the footer stays in view while the body scrolls. */
  stickyFooter?: boolean;
  /** On unless `false`: a finger or the mouse pulls the Drawer back to its side to close it. Where the content scrolls, it scrolls first, and the pull starts once it is at its end. A press on a field, a button, a link, a slider or an element with `data-drawer-no-swipe` never pulls. */
  withSwipe?: boolean;
  /** The part of its size that the Drawer is pulled by before letting go asks to close it, 0.25 unless given. A quick flick asks sooner. */
  swipeThreshold?: number;
  /** Shows a bar at the Drawer's inner edge that pulls it from the first move. */
  withHandle?: boolean;
  /** Where the bar of `withHandle` is, `outside` the Drawer unless given. */
  dragHandlePosition?: "inside" | "outside";
  /** The sizes at which the Drawer can rest: each a part of the page up to `1`, a number of pixels above `1`, or a percentage or pixels as a string, such as `"50%"` or `"320px"`; no other unit is taken. An open on-screen keyboard makes the page shorter for a Drawer at the top or the bottom. Pulling it moves it from one to another, and past the smallest it closes. `size` then does nothing. */
  snapPoints?: readonly DrawerSnapPoint[];
  /** The snap point that the Drawer rests at. Giving it makes it controlled: the Drawer goes back to it until the app changes it. */
  activeSnapPoint?: DrawerSnapPoint;
  /** The snap point that the Drawer rests at each time it opens, the largest unless given. */
  defaultActiveSnapPoint?: DrawerSnapPoint;
  /** Called with the snap point that the user pulled the Drawer to, when it is not the one it rested at. */
  onSnapPointChange?: (point: DrawerSnapPoint) => void;
};

export const drawerRootPropNames = everyKeyOf<DrawerRootOwnProps>()([
  "opened",
  "onClose",
  "closeOnEscape",
  "closeOnClickOutside",
  "trapFocus",
  "returnFocus",
  "lockScroll",
  "keepMounted",
  "keepMountedMode",
  "scrollAreaComponent",
  "withinPortal",
  "portalProps",
  "transitionProps",
  "onEnterTransitionEnd",
  "onExitTransitionEnd",
  "position",
  "size",
  "offset",
  "radius",
  "padding",
  "shadow",
  "zIndex",
  "fullScreen",
  "fullScreenBelow",
  "stickyHeader",
  "stickyFooter",
  "withSwipe",
  "swipeThreshold",
  "withHandle",
  "dragHandlePosition",
  "snapPoints",
  "activeSnapPoint",
  "defaultActiveSnapPoint",
  "onSnapPointChange",
]);

export const drawerRootDefaults = {
  ...modalRootDefaults,
  position: "left",
  stickyHeader: true,
  stickyFooter: true,
  withSwipe: true,
  swipeThreshold: 0.25,
  withHandle: false,
  dragHandlePosition: "outside",
} as const;

const motion = {
  duration: 250,
  exitDuration: 200,
  timingFunction: "cubic-bezier(0.32, 0.72, 0, 1)",
} as const;

const beyond = scaled("100% + var(--drawer-offset, 0px) + 0.5rem");

const slides = (axis: "X" | "Y", way: 1 | -1): ModalTransitionStyles => ({
  in: { transform: `translate${axis}(0)` },
  out: { transform: `translate${axis}(calc(${way} * (${beyond})))` },
  transitionProperty: "transform",
});

const slidesFrom = {
  top: slides("Y", -1),
  right: slides("X", 1),
  bottom: slides("Y", 1),
  left: slides("X", -1),
} as const satisfies Record<Edge, ModalTransitionStyles>;

type DrawerBaseInput = Readonly<
  WithDefaults<DrawerRootOwnProps, typeof drawerRootDefaults> & { id?: unknown }
>;

export function createDrawerBase(props: DrawerBaseInput) {
  const direction = createDirection().dir;
  const edge = createMemo(() =>
    direction() === "rtl" && axisOf(props.position) === "x"
      ? opposite[props.position]
      : props.position,
  );
  const below = createBelowWidth(() => props.fullScreenBelow);
  const swipe = createDrawerSwipe({ props, edge, swipedAway: () => base.swipedAway() });
  let viewport: HTMLElement | undefined;
  const fullScreen = () => !swipe.snaps() && (props.fullScreen === true || below());
  const layoutMod = () => ({
    position: edge(),
    fullScreen: fullScreen(),
    autoSize: props.size === "auto" && !swipe.snaps() && !fullScreen(),
    snap: swipe.snaps(),
  });
  const base = createModalBase(props, {
    content: () => ({ ...motion, transition: slidesFrom[edge()] }),
    overlay: motion,
    layoutMod,
    scrollAreaStyle: () =>
      layoutMod().autoSize
        ? { display: "flex", "flex-direction": "column", "max-height": "var(--drawer-most)" }
        : { height: "100%" },
  });
  return {
    ...base,
    setViewport: (element: HTMLElement) => {
      viewport = element;
    },
    setContent: (element: HTMLElement) => {
      base.setContent(element);
      element.addEventListener("focus", () => {
        if (untrack(base.scrollArea) === undefined) viewport?.focus({ preventScroll: true });
      });
    },
    swipe,
    edge,
    placement: (): JSX.CSSProperties => {
      const fills = fullScreen() || swipe.snaps();
      return {
        "--drawer-length": fills ? "auto" : "initial",
        "--drawer-rest": fullScreen() ? "0px" : "initial",
        ...swipe.style(),
      };
    },
    handle: () => (props.withHandle ? props.dragHandlePosition : undefined),
    stickyHeader: () => props.stickyHeader,
    stickyFooter: () => props.stickyFooter,
  };
}

export type DrawerBase = ReturnType<typeof createDrawerBase>;
