import * as stylex from "@stylexjs/stylex";
import { useModal } from "#/src/modal-context.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    alignItems: "center",
    backgroundColor: tokens["--osechi-color-body"],
    display: "flex",
    fontFamily: tokens["--osechi-font-family"],
    justifyContent: "space-between",
    padding: `var(--mb-padding, ${tokens["--osechi-spacing-md"]})`,
    position: "sticky",
    top: 0,
    zIndex: 1000,
  },
});

export type ModalHeaderProps = ElementProps<"header", typeof styles>;

const defaults = defaultsOf<ModalHeaderProps>("ModalHeader")({});

export function ModalHeader(rawProps: ModalHeaderProps) {
  const props = withDefaults(defaults, rawProps);
  const modal = useModal("Modal.Header");
  const { root } = createParts("ModalHeader", styles, props, {
    keep: ["children"],
    carried: modal.carried({ root: "header" }),
  });
  return <header {...root}>{props.children}</header>;
}

ModalHeader.classes = { root: stableClass("ModalHeader", "root") };
ModalHeader.extend = extend<ModalHeaderProps>;
ModalHeader.withProps = withProps(ModalHeader);
