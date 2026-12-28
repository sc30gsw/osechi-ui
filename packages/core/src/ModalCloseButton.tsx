import * as stylex from "@stylexjs/stylex";
import { CloseButton, type CloseButtonProps } from "#/src/CloseButton.tsx";
import { useModal } from "#/src/modal-context.ts";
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

const styles = stylex.create({
  root: {
    marginInlineStart: "auto",
  },
});

export type ModalCloseButtonProps = ElementProps<
  "button",
  typeof styles,
  {
    size?: CloseButtonProps["size"];
    variant?: CloseButtonProps["variant"];
    radius?: CloseButtonProps["radius"];
    iconSize?: CloseButtonProps["iconSize"];
    icon?: CloseButtonProps["icon"];
    disabled?: CloseButtonProps["disabled"];
    children?: CloseButtonProps["children"];
  }
>;

const defaults = defaultsOf<ModalCloseButtonProps>("ModalCloseButton")({
  variant: "transparent",
});

export function ModalCloseButton(rawProps: ModalCloseButtonProps) {
  const props = withDefaults(defaults, rawProps);
  const modal = useModal("Modal.CloseButton");
  const carried = modal.carried({ root: "close" });
  const { root } = modal.behaviour.bind(
    createParts("ModalCloseButton", styles, props, {
      keep: ["children", "size", "variant"],
      own: { "aria-label": "Close" },
      carried,
      wraps: [],
    }),
    { root: { slot: "close" } },
  );
  return (
    <CloseButton
      {...root}
      size={props.size}
      variant={props.variant}
      unstyled={isUnstyled(props, carried)}
    >
      {props.children}
    </CloseButton>
  );
}

ModalCloseButton.classes = { root: stableClass("ModalCloseButton", "root") };
ModalCloseButton.extend = extend<ModalCloseButtonProps>;
ModalCloseButton.withProps = withProps(ModalCloseButton);
