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
    "--osechi-field-fill": "initial",
    "--osechi-field-shadow": "initial",
    backgroundColor: tokens["--osechi-color-body"],
    borderColor: tokens["--osechi-color-border"],
    borderRadius: {
      default: `var(--modal-content-radius, var(--modal-radius, var(${defaultRadius.property}, min(2rem, ${tokens["--osechi-radius-3xl"]}))))`,
      "[data-full-screen]": 0,
    },
    borderStyle: "solid",
    borderWidth: "1px",
    boxShadow: `var(--modal-content-shadow, var(--mb-shadow, ${tokens["--osechi-shadow-md"]}))`,
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    height: {
      default: "fit-content",
      "[data-full-screen]": "100%",
    },
    inset: 0,
    marginBlockEnd: {
      default: "auto",
      "[data-full-screen]": 0,
    },
    marginBlockStart: {
      default: "var(--modal-y-offset)",
      "[data-full-screen]": 0,
      "[data-centered]": "auto",
    },
    marginInline: {
      default: "auto",
      "[data-full-screen]": 0,
    },
    maxHeight: {
      default: "calc(100% - 2 * var(--modal-y-offset))",
      "[data-full-screen]": "none",
    },
    maxWidth: {
      default: "calc(100% - 2 * var(--modal-x-offset))",
      "[data-full-screen]": "none",
    },
    opacity: {
      default: "var(--layer-in-opacity, 1)",
      "[data-hidden]": 0,
      "[data-starting-style]": "var(--layer-out-opacity, 1)",
      "[data-ending-style]": "var(--layer-out-opacity, 1)",
    },
    overflow: "auto",
    overscrollBehavior: "contain",
    padding: 0,
    pointerEvents: {
      default: "auto",
      "[data-hidden]": "none",
    },
    transform: {
      default: "var(--layer-in-transform, none)",
      "[data-starting-style]": "var(--layer-out-transform, none)",
      "[data-ending-style]": "var(--layer-out-transform, none)",
    },
    transformOrigin: {
      default: "var(--layer-in-transform-origin, center)",
      "[data-starting-style]": "var(--layer-out-transform-origin, center)",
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
    transitionProperty: "var(--layer-transition-property, none)",
    transitionTimingFunction: "var(--layer-timing-function, ease)",
    width: {
      default: "var(--modal-size)",
      "[data-full-screen]": "100%",
    },
    zIndex: "var(--mb-z-index)",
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
  const { root } = modal.behaviour.bind(
    createParts(modalContentVariables, styles, props, {
      keep: ["children", "transitionProps"],
      variables: { "modal-content-radius": "radius", "modal-content-shadow": "shadow" },
      mod: modal.contentMod,
      keptStyle: modal.createContentMotion(() => props.transitionProps),
      fallback: {
        "aria-labelledby": modal.title.current,
        "aria-describedby": modal.body.current,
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
  return (
    <div {...root}>
      <ModalScrollArea component={modal.scrollArea()} maxHeight={modal.scrollAreaMaxHeight()}>
        {body()}
      </ModalScrollArea>
    </div>
  );
}

ModalContent.classes = { root: stableClass("ModalContent", "root") };
ModalContent.extend = extend<ModalContentProps>;
ModalContent.withProps = withProps(ModalContent);
