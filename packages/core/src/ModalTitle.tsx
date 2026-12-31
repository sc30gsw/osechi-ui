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
    fontSize: tokens["--osechi-font-size-md"],
    fontWeight: tokens["--osechi-font-weight-medium"],
    lineHeight: 1.5,
    margin: 0,
  },
});

export type ModalTitleProps = ElementProps<"h2", typeof styles>;

const defaults = defaultsOf<ModalTitleProps>("ModalTitle")({});

export function ModalTitle(rawProps: ModalTitleProps) {
  const props = withDefaults(defaults, rawProps);
  const modal = useModal("Modal.Title");
  const id = modal.title.add(() => props.id);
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

ModalTitle.classes = { root: stableClass("ModalTitle", "root") };
ModalTitle.extend = extend<ModalTitleProps>;
ModalTitle.withProps = withProps(ModalTitle);
