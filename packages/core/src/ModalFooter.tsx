import * as stylex from "@stylexjs/stylex";
import { dialogFooterLook } from "#/src/dialog-footer-look.ts";
import { useModal } from "#/src/modal-context.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const padding = `var(--mb-padding, calc(1.5 * ${tokens["--osechi-spacing-md"]}))`;
const clippedEdge = "2rem";

const own = stylex.create({
  root: {
    borderEndEndRadius: "inherit",
    borderEndStartRadius: "inherit",
    paddingBlockEnd: `calc(${padding} + var(--modal-safe-below, 0px))`,
    position: { default: "relative", "[data-sticky]": "sticky" },
    "::before": {
      borderRadius: {
        default: "inherit",
        ":not([data-slot=dialog-content] > *)": "0 0 var(--modal-corner, 0) var(--modal-corner, 0)",
      },
      boxShadow: "var(--modal-edge, none)",
      content: "var(--modal-part-edge, none)",
      inset: 0,
      top: `-${clippedEdge}`,
      clipPath: `inset(${clippedEdge} 0 0)`,
      pointerEvents: "none",
      position: "absolute",
    },
  },
});

const styles = withSharedLook(dialogFooterLook, own);

export type ModalFooterProps = ElementProps<"footer", typeof styles>;

const defaults = defaultsOf<ModalFooterProps>("ModalFooter")({});

export function ModalFooter(rawProps: ModalFooterProps) {
  const props = withDefaults(defaults, rawProps);
  const modal = useModal("Modal.Footer");
  const { root } = createParts("ModalFooter", styles, props, {
    keep: ["children"],
    mod: () => ({ sticky: modal.stickyFooter() }),
    carried: modal.carried({ root: "footer" }),
  });
  return <footer {...root}>{props.children}</footer>;
}

ModalFooter.classes = { root: stableClass("ModalFooter", "root") };
ModalFooter.extend = extend<ModalFooterProps>;
ModalFooter.withProps = withProps(ModalFooter);
