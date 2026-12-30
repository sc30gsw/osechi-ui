import * as stylex from "@stylexjs/stylex";
import { children, untrack } from "solid-js";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { useModal } from "#/src/modal-context.ts";
import type { ModalPartTransitionProps } from "#/src/modal-motion.ts";
import { ModalScrollArea } from "#/src/modal-scroll-area.tsx";
import { modalContentVariables } from "#/src/ModalContent.variables.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { ScaleKey, VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--modal-content-radius": "initial",
    "--modal-content-shadow": "initial",
    "--modal-corner": {
      default: `var(--modal-content-radius, var(--modal-radius, var(${defaultRadius.property}, min(2rem, ${tokens["--osechi-radius-3xl"]}))))`,
      "[data-full-screen]": "0px",
    },
    "--modal-edge": {
      default: `var(--modal-content-shadow, var(--mb-shadow, ${tokens["--osechi-shadow-md"]}))`,
      "[data-full-screen]": "var(--modal-content-shadow, var(--mb-shadow, none))",
    },
    "--modal-margin-below": {
      default: "max(var(--modal-x-offset), env(safe-area-inset-bottom))",
      "@media (min-width: 40rem)": "auto",
    },
    "--modal-part-edge": { default: '""', "[data-scroll-area]": "none" },
    "--modal-safe-below": {
      default: "0px",
      "[data-full-screen]": "env(safe-area-inset-bottom, 0px)",
    },
    "--modal-space-below": {
      default:
        "var(--modal-y-offset, max(5dvh, var(--modal-x-offset), env(safe-area-inset-bottom)))",
      "@media (min-width: 40rem)": "var(--modal-y-offset, 5dvh)",
      "[data-centered]": "var(--modal-y-offset, 5dvh)",
    },
    "--modal-stack-placed": {
      default: "var(--modal-y-offset, -100000px)",
      "[data-centered]": "-100000px",
    },
    "--modal-stack-share": {
      default: 1,
      "@media (min-width: 40rem)": 0.5,
      "[data-centered]": 0.5,
    },
    "--scrollarea-scrollbar-z-index": { default: "initial", "[data-scroll-area]": 1001 },
    backgroundColor: tokens["--osechi-color-overlay"],
    borderRadius: "var(--modal-corner)",
    boxShadow: "var(--modal-edge)",
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    display: { default: null, "[data-full-screen]:popover-open": "flex" },
    flexDirection: "column",
    height: {
      default: "fit-content",
      "[data-full-screen]": "100%",
    },
    bottom: {
      default: "var(--keyboard-inset, 0px)",
      "[data-full-screen]": 0,
    },
    inset: 0,
    marginBlockEnd: {
      default: "var(--modal-margin-below)",
      "[data-full-screen]": 0,
      "[data-centered]": "auto",
    },
    marginBlockStart: {
      default: "var(--modal-y-offset, auto)",
      "[data-full-screen]": 0,
      "[data-centered]": "auto",
    },
    marginInline: {
      default: "auto",
      "[data-full-screen]": 0,
    },
    maxHeight: {
      default:
        "calc(100% - var(--modal-y-offset, 5dvh) - var(--modal-space-below) - var(--keyboard-inset, 0px))",
      "[data-behind]": "calc(var(--modal-stack-height, 100%) - 14px * var(--modal-stack-depth))",
      "[data-full-screen]": "none",
    },
    maxWidth: {
      default: "calc(100% - 2 * var(--modal-x-offset))",
      "[data-behind]": "calc(var(--modal-stack-width, 100%) - 14px * var(--modal-stack-depth))",
      "[data-full-screen]": "none",
    },
    opacity: {
      default: "var(--layer-in-opacity, 1)",
      "[data-starting-style]": "var(--layer-from-opacity, 1)",
      "[data-ending-style]": "var(--layer-out-opacity, 1)",
      "[data-stacked][data-hidden]": 0,
    },
    overflow: { default: "auto", "[data-held]": "hidden" },
    overscrollBehavior: "contain",
    padding: 0,
    pointerEvents: {
      default: "auto",
      "[data-hidden]": "none",
    },
    transform: {
      default: "var(--layer-in-transform, none)",
      "[data-starting-style]": "var(--layer-from-transform, none)",
      "[data-ending-style]": "var(--layer-out-transform, none)",
    },
    transformOrigin: {
      default: "var(--layer-in-transform-origin, center)",
      "[data-starting-style]": "var(--layer-from-transform-origin, center)",
      "[data-ending-style]": "var(--layer-out-transform-origin, center)",
    },
    transitionDelay: {
      default: "var(--layer-enter-delay, 0ms)",
      "[data-ending-style]": "var(--layer-exit-delay, 0ms)",
    },
    transitionDuration: {
      default: "var(--layer-enter-duration, 0ms)",
      "[data-ending-style]": "var(--layer-exit-duration, 0ms)",
    },
    transitionProperty: {
      default: "var(--layer-transition-property, none)",
      "[data-stacked]":
        "var(--layer-transition-property, opacity), opacity, translate, max-width, max-height",
    },
    transitionTimingFunction: "var(--layer-timing-function, ease)",
    translate: {
      default: "none",
      "[data-behind]":
        "0 calc(min(0px, max((100% - var(--modal-stack-height, 100%)) * var(--modal-stack-share), var(--modal-stack-placed))) - 9px * var(--modal-stack-depth))",
    },
    width: {
      default: "var(--modal-size)",
      "[data-full-screen]": "100%",
    },
    zIndex: "var(--mb-z-index)",
    "::after": {
      borderRadius: "inherit",
      boxShadow: "inherit",
      content: { default: "none", "[data-scroll-area]": '""' },
      inset: 0,
      pointerEvents: "none",
      position: "absolute",
      zIndex: 1000,
    },
  },
});

export type ModalContentProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The content's corners, over the `radius` of `Modal.Root`. */
    radius?: VariableProp<typeof modalContentVariables, "modal-content-radius">;
    /** The content's shadow, over the `shadow` of `Modal.Root`. */
    shadow?: VariableProp<
      typeof modalContentVariables,
      "modal-content-shadow",
      ScaleKey<"shadow"> | (string & {})
    >;
    /** Each value given here takes the place of the same one in the `transitionProps` of `Modal.Root`, for the content alone. */
    transitionProps?: ModalPartTransitionProps;
  }
>;

const defaults = defaultsOf<ModalContentProps>(modalContentVariables)({});

export function ModalContent(rawProps: ModalContentProps) {
  const props = withDefaults(defaults, rawProps);
  const modal = useModal("Modal.Content");
  const motion = modal.createContentMotion(() => props.transitionProps);
  const { root } = modal.behaviour.bind(
    createParts(modalContentVariables, styles, props, {
      keep: ["children", "transitionProps"],
      variables: { "modal-content-radius": "radius", "modal-content-shadow": "shadow" },
      mod: modal.contentMod,
      keptStyle: () => ({ ...motion(), ...modal.contentStyle() }),
      fallback: {
        "aria-labelledby": modal.title.current,
        "aria-describedby": modal.body.current,
        inert: () => modal.contentInert() || undefined,
      },
      carried: modal.carried({ root: "content" }),
    }),
    {
      root: {
        slot: "content",
        ours: ["aria-labelledby", "aria-describedby"],
        own: { ref: modal.setContent },
        props: () => ({
          get initialFocus() {
            return modal.initialFocus();
          },
          finalFocus: modal.returnFocus() ? "trigger" : "none",
          keepMounted: true,
        }),
      },
    },
  );
  const body = children(() => modal.mountsContent() && props.children);
  untrack(body);
  const held = () => {
    const width = modal.heldWidth();
    return width === undefined ? { display: "contents" } : { display: "block", width };
  };
  const scrolled = () => (
    <ModalScrollArea component={modal.scrollArea()} sizing={modal.scrollAreaStyle()}>
      {body()}
    </ModalScrollArea>
  );
  return <div {...root}>{modal.stacked ? <div style={held()}>{scrolled()}</div> : scrolled()}</div>;
}

ModalContent.classes = { root: stableClass("ModalContent", "root") };
ModalContent.extend = extend<ModalContentProps>;
ModalContent.withProps = withProps(ModalContent);
