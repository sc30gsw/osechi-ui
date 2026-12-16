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

const styles = stylex.create({
  root: {
    padding: "1rem",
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
