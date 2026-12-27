import * as stylex from "@stylexjs/stylex";
import { dialogOverlayLook } from "#/src/dialog-overlay-look.ts";
import { useDrawer } from "#/src/drawer-context.ts";
import type { DrawerPartTransitionProps } from "#/src/drawer-motion.ts";
import { Overlay, type OverlayProps } from "#/src/Overlay.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { isUnstyled } from "#/src/part-sources.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";

const own = stylex.create({
  root: {
    opacity: {
      default: "calc(1 - var(--drawer-progress, 0))",
      "[data-ending-style]": 0,
      "[data-starting-style]": "var(--layer-from-opacity, 0)",
    },
    transitionProperty: { default: "opacity", "[data-dragging]": "none" },
  },
});

const styles = withSharedLook(dialogOverlayLook, own);

export type DrawerOverlayProps = ElementProps<
  "div",
  typeof styles,
  {
    color?: OverlayProps["color"];
    backgroundOpacity?: OverlayProps["backgroundOpacity"];
    gradient?: OverlayProps["gradient"];
    blur?: OverlayProps["blur"];
    radius?: OverlayProps["radius"];
    center?: OverlayProps["center"];
    /** `--overlay-z-index`, the `zIndex` of `Drawer.Root` unless given. The overlay is in the top layer, so it changes nothing a user sees. */
    zIndex?: OverlayProps["zIndex"];
    children?: OverlayProps["children"];
    /** Each value given here takes the place of the same one in the `transitionProps` of `Drawer.Root`, for the overlay alone. The overlay always fades. */
    transitionProps?: Omit<DrawerPartTransitionProps, "transition">;
  }
>;

const defaults = defaultsOf<DrawerOverlayProps>("DrawerOverlay")({});

export function DrawerOverlay(rawProps: DrawerOverlayProps) {
  const props = withDefaults(defaults, rawProps);
  const drawer = useDrawer("Drawer.Overlay");
  const carried = drawer.carried({ root: "overlay" });
  const motion = drawer.createOverlayMotion(() => props.transitionProps);
  const { root } = drawer.behaviour.bind(
    createParts("DrawerOverlay", styles, props, {
      keep: ["children", "transitionProps", "zIndex"],
      mod: () => ({ dragging: drawer.swipe.dragging() }),
      keptStyle: () => ({ ...motion(), "--drawer-progress": String(drawer.swipe.progress()) }),
      carried,
      wraps: [],
    }),
    { root: { slot: "backdrop" } },
  );
  return (
    <Overlay {...root} fixed zIndex={props.zIndex} unstyled={isUnstyled(props, carried)}>
      {props.children}
    </Overlay>
  );
}

DrawerOverlay.classes = { root: stableClass("DrawerOverlay", "root") };
DrawerOverlay.extend = extend<DrawerOverlayProps>;
DrawerOverlay.withProps = withProps(DrawerOverlay);
