import * as stylex from "@stylexjs/stylex";
import { useModal } from "#/src/modal-base.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--overlay-z-index": "var(--mb-z-index)",
    backgroundColor: {
      default: tokens["--osechi-color-backdrop"],
      "[data-covered]": "transparent",
    },
    border: 0,
    height: "100%",
    inset: 0,
    margin: 0,
    opacity: {
      default: 1,
      "[data-starting-style]": 0,
      "[data-ending-style]": 0,
    },
    overflow: "hidden",
    overscrollBehavior: "contain",
    padding: 0,
    pointerEvents: {
      default: null,
      "[data-through]": "none",
    },
    transitionDelay: {
      default: "var(--modal-enter-delay, 0ms)",
      "[data-ending-style]": "var(--modal-exit-delay, 0ms)",
    },
    transitionDuration: {
      default: "var(--modal-enter-duration, 0ms)",
      "[data-ending-style]": "var(--modal-exit-duration, 0ms)",
    },
    transitionProperty: "opacity",
    transitionTimingFunction: "var(--modal-timing-function, ease)",
    width: "100%",
    zIndex: "var(--overlay-z-index)",
  },
});

export type ModalOverlayProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<ModalOverlayProps>("ModalOverlay")({});

export function ModalOverlay(rawProps: ModalOverlayProps) {
  const props = withDefaults(defaults, rawProps);
  const modal = useModal("Modal.Overlay");
  const { root } = modal.behaviour.bind(
    createParts("ModalOverlay", styles, props, {
      keep: ["children"],
      mod: modal.overlayMod,
      carried: modal.carried({ root: "overlay" }),
    }),
    { root: { slot: "backdrop" } },
  );
  return <div {...root}>{props.children}</div>;
}

ModalOverlay.extend = extend<ModalOverlayProps>;
ModalOverlay.withProps = withProps(ModalOverlay);
