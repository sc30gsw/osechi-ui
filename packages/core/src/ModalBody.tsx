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

const padding = `var(--mb-padding, ${tokens["--osechi-spacing-md"]})`;

const styles = stylex.create({
  root: {
    padding,
    paddingTop: {
      default: 0,
      ":only-child": padding,
    },
  },
});

export type ModalBodyProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<ModalBodyProps>("ModalBody")({});

export function ModalBody(rawProps: ModalBodyProps) {
  const props = withDefaults(defaults, rawProps);
  const modal = useModal("Modal.Body");
  const { root } = createParts("ModalBody", styles, props, {
    keep: ["children"],
    carried: modal.carried({ root: "body" }),
  });
  return <div {...root}>{props.children}</div>;
}

ModalBody.extend = extend<ModalBodyProps>;
ModalBody.withProps = withProps(ModalBody);
