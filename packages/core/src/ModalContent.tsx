import * as stylex from "@stylexjs/stylex";
import { children, untrack } from "solid-js";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { useModal } from "#/src/modal-base.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  type PartAttributes,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    backgroundColor: tokens["--osechi-color-body"],
    borderColor: tokens["--osechi-color-border"],
    borderRadius: {
      default: `var(--modal-radius, var(${defaultRadius.property}, min(2rem, ${tokens["--osechi-radius-3xl"]})))`,
      "[data-full-screen]": 0,
    },
    borderStyle: "solid",
    borderWidth: "1px",
    boxShadow: `var(--mb-shadow, ${tokens["--osechi-shadow-md"]})`,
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
      "[data-centered]": "auto",
      "[data-full-screen]": 0,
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
      default: "var(--modal-in-opacity, 1)",
      "[data-starting-style]": "var(--modal-out-opacity, 1)",
      "[data-ending-style]": "var(--modal-out-opacity, 1)",
    },
    overflow: "auto",
    overscrollBehavior: "contain",
    padding: 0,
    transform: {
      default: "var(--modal-in-transform, none)",
      "[data-starting-style]": "var(--modal-out-transform, none)",
      "[data-ending-style]": "var(--modal-out-transform, none)",
    },
    transformOrigin: "var(--modal-transform-origin, center)",
    transitionDelay: {
      default: "var(--modal-enter-delay, 0ms)",
      "[data-ending-style]": "var(--modal-exit-delay, 0ms)",
    },
    transitionDuration: {
      default: "var(--modal-enter-duration, 0ms)",
      "[data-ending-style]": "var(--modal-exit-duration, 0ms)",
    },
    transitionProperty: "var(--modal-transition-property, none)",
    transitionTimingFunction: "var(--modal-timing-function, ease)",
    width: {
      default: "var(--modal-size)",
      "[data-full-screen]": "100%",
    },
    zIndex: "var(--mb-z-index)",
  },
});

export type ModalContentProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<ModalContentProps>("ModalContent")({});

export function ModalContent(rawProps: ModalContentProps) {
  const props = withDefaults(defaults, rawProps);
  const modal = useModal("Modal.Content");
  const carried = modal.carried({ root: "content" });
  const labelledBy = (attributes: PartAttributes | undefined) => {
    const given = attributes?.["aria-labelledby"];
    return given === undefined ? undefined : String(given);
  };
  const { root } = modal.behaviour.bind(
    createParts("ModalContent", styles, props, {
      keep: ["children"],
      mod: modal.contentMod,
      own: {
        get "aria-labelledby"() {
          return (
            labelledBy(props.attributes?.root) ??
            labelledBy(carried.from.attributes?.content) ??
            modal.labelledBy()
          );
        },
      },
      carried,
    }),
    {
      root: {
        slot: "content",
        ours: ["aria-labelledby"],
        props: () => ({
          finalFocus: modal.returnFocus() ? "trigger" : "none",
          keepMounted: true,
        }),
      },
    },
  );
  const body = children(() => modal.mountsContent() && props.children);
  untrack(body);
  return <div {...root}>{body()}</div>;
}

ModalContent.extend = extend<ModalContentProps>;
ModalContent.withProps = withProps(ModalContent);
