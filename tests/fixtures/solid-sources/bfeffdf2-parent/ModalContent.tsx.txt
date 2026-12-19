import * as stylex from "@stylexjs/stylex";
import { children, untrack } from "solid-js";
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
    borderRadius: tokens["--osechi-radius-md"],
    borderStyle: "solid",
    borderWidth: "1px",
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    height: "fit-content",
    inset: 0,
    margin: "auto",
    maxHeight: "calc(100% - 2rem)",
    maxWidth: "min(32rem, calc(100vw - 2rem))",
    overflow: "auto",
    overscrollBehavior: "contain",
    padding: 0,
    width: "100%",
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
