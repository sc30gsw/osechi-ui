import * as stylex from "@stylexjs/stylex";
import { createUniqueId } from "solid-js";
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
    fontSize: "1.125rem",
    margin: 0,
  },
});

export type ModalTitleProps = ElementProps<"h2", typeof styles>;

const defaults = defaultsOf<ModalTitleProps>("ModalTitle")({});

export function ModalTitle(rawProps: ModalTitleProps) {
  const props = withDefaults(defaults, rawProps);
  const modal = useModal("Modal.Title");
  const generated = createUniqueId();
  const id = () => (typeof props.id === "string" ? props.id : generated);
  modal.entitle(id);
  const { root } = modal.behaviour.bind(
    createParts("ModalTitle", styles, props, {
      keep: ["children"],
      own: {
        get id() {
          return id();
        },
      },
      carried: modal.carried({ root: "title" }),
    }),
    { root: { slot: "title" } },
  );
  return <h2 {...root}>{props.children}</h2>;
}

ModalTitle.extend = extend<ModalTitleProps>;
ModalTitle.withProps = withProps(ModalTitle);
