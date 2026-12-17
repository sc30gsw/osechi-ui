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
    borderRadius: `var(--modal-radius, var(${defaultRadius.property}, min(2rem, ${tokens["--osechi-radius-3xl"]})))`,
    borderStyle: "solid",
    borderWidth: "1px",
    boxShadow: `var(--mb-shadow, ${tokens["--osechi-shadow-md"]})`,
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    height: "fit-content",
    inset: 0,
    margin: "auto",
    maxHeight: "calc(100% - 2rem)",
    maxWidth: "calc(100% - 2rem)",
    overflow: "auto",
    overscrollBehavior: "contain",
    padding: 0,
    width: "var(--modal-size)",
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
