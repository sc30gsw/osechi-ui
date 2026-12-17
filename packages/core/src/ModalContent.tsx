import * as stylex from "@stylexjs/stylex";
import { children, untrack } from "solid-js";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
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
    overflow: "auto",
    overscrollBehavior: "contain",
    padding: 0,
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
  const { root } = modal.behaviour.bind(
    createParts("ModalContent", styles, props, {
      keep: ["children"],
      mod: modal.contentMod,
      carried: modal.carried({ root: "content" }),
    }),
    {
      root: {
        slot: "content",
        props: () => ({
          finalFocus: modal.returnFocus() ? "trigger" : "none",
          keepMounted: true,
        }),
      },
    },
  );
  const body = children(() => modal.mountsContent() && props.children);
  untrack(body);
  return (
    <div {...root} aria-labelledby={modal.labelledBy()}>
      {body()}
    </div>
  );
}

ModalContent.extend = extend<ModalContentProps>;
ModalContent.withProps = withProps(ModalContent);
