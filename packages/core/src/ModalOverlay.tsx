import * as stylex from "@stylexjs/stylex";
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
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--overlay-color": tokens["--osechi-color-backdrop"],
    "--overlay-opacity": "1",
    "--overlay-z-index": {
      default: null,
      "[data-fixed]": "var(--mb-z-index)",
    },
    height: "100%",
    margin: 0,
    opacity: {
      default: 1,
      "[data-ending-style]": 0,
      "[data-starting-style]": "var(--layer-from-opacity, 0)",
    },
    overflow: "clip",
    padding: 0,
    pointerEvents: "auto",
    transitionDelay: {
      default: "var(--layer-enter-delay, 0ms)",
      "[data-ending-style]": "var(--layer-exit-delay, 0ms)",
    },
    transitionDuration: {
      default: "var(--layer-enter-duration, 0ms)",
      "[data-ending-style]": "var(--layer-exit-duration, 0ms)",
    },
    transitionProperty: "opacity",
    transitionTimingFunction: "var(--layer-timing-function, ease)",
    visibility: {
      default: null,
      "[data-covered]": "hidden",
    },
    width: "100%",
  },
});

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
    { root: { slot: "backdrop" } },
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
