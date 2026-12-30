import * as stylex from "@stylexjs/stylex";
import { dialogOverlayLook } from "#/src/dialog-overlay-look.ts";
import { useModal } from "#/src/modal-context.ts";
import type { ModalPartTransitionProps } from "#/src/modal-motion.ts";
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
      default: 1,
      "[data-ending-style]": 0,
      "[data-starting-style]": "var(--layer-from-opacity, 0)",
    },
    transitionProperty: "opacity",
    visibility: {
      default: null,
      "[data-hidden]": "hidden",
    },
  },
});

const styles = withSharedLook(dialogOverlayLook, own);

export type ModalOverlayProps = ElementProps<
  "div",
  typeof styles,
  {
    color?: OverlayProps["color"];
    backgroundOpacity?: OverlayProps["backgroundOpacity"];
    gradient?: OverlayProps["gradient"];
    blur?: OverlayProps["blur"];
    radius?: OverlayProps["radius"];
    center?: OverlayProps["center"];
    /** `--overlay-z-index`, the `zIndex` of `Modal.Root` unless given. The overlay is in the top layer, so it changes nothing a user sees. */
    zIndex?: OverlayProps["zIndex"];
    children?: OverlayProps["children"];
    /** Each value given here takes the place of the same one in the `transitionProps` of `Modal.Root`, for the overlay alone. The overlay always fades. */
    transitionProps?: Omit<ModalPartTransitionProps, "transition">;
  }
>;

const defaults = defaultsOf<ModalOverlayProps>("ModalOverlay")({});

export function ModalOverlay(rawProps: ModalOverlayProps) {
  const props = withDefaults(defaults, rawProps);
  const modal = useModal("Modal.Overlay");
  const carried = modal.carried({ root: "overlay" });
  const { root } = modal.behaviour.bind(
    createParts("ModalOverlay", styles, props, {
      keep: ["children", "transitionProps", "zIndex"],
      mod: modal.overlayMod,
      keptStyle: modal.createOverlayMotion(() => props.transitionProps),
      carried,
      wraps: [],
    }),
    { root: { slot: "backdrop", own: { ref: modal.setOverlay } } },
  );
  return (
    <Overlay {...root} fixed zIndex={props.zIndex} unstyled={isUnstyled(props, carried)}>
      {props.children}
    </Overlay>
  );
}

ModalOverlay.classes = { root: stableClass("ModalOverlay", "root") };
ModalOverlay.extend = extend<ModalOverlayProps>;
ModalOverlay.withProps = withProps(ModalOverlay);
