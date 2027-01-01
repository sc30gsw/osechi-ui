import * as stylex from "@stylexjs/stylex";
import { focusRing } from "#/src/focus-ring.stylex.ts";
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

const padding = `var(--mb-padding, calc(1.5 * ${tokens["--osechi-spacing-md"]}))`;
const roomForFocusRing = `min(${focusRing.width} + ${focusRing.outside}, ${padding} / 2)`;

const styles = stylex.create({
  root: {
    "--modal-part-edge": "none",
    "--scrollarea-scrollbar-z-index": "initial",
    color: tokens["--osechi-color-muted"],
    flex: "1 0 auto",
    fontSize: tokens["--osechi-font-size-sm"],
    lineHeight: 1.43,
    padding,
    paddingBottom: {
      default: padding,
      ":has(+ footer)": roomForFocusRing,
    },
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
  const id = modal.body.add(() => props.id);
  const { root } = modal.behaviour.bind(
    createParts("ModalBody", styles, props, {
      keep: ["children"],
      own: {
        get id() {
          return id();
        },
      },
      carried: modal.carried({ root: "body" }),
    }),
    { root: { slot: "description" } },
  );
  return <div {...root}>{props.children}</div>;
}

ModalBody.classes = { root: stableClass("ModalBody", "root") };
ModalBody.extend = extend<ModalBodyProps>;
ModalBody.withProps = withProps(ModalBody);
