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

const clippedEdge = "2rem";
const padding = `var(--mb-padding, calc(1.5 * ${tokens["--osechi-spacing-md"]}))`;
const spaceBelow = `calc(${padding} / 2)`;
const roomForFocusRing = `min(${focusRing.width} + ${focusRing.outside}, ${spaceBelow})`;

const styles = stylex.create({
  root: {
    alignItems: "center",
    backgroundClip: "padding-box",
    backgroundColor: tokens["--osechi-color-overlay"],
    borderBlockEndColor: "transparent",
    borderBlockEndStyle: {
      default: "solid",
      "@media (forced-colors: active)": "none",
    },
    borderBlockEndWidth: roomForFocusRing,
    borderEndEndRadius: 0,
    borderEndStartRadius: 0,
    borderStartEndRadius: "inherit",
    borderStartStartRadius: "inherit",
    display: "flex",
    fontFamily: tokens["--osechi-font-family"],
    justifyContent: "space-between",
    marginBlockEnd: {
      default: null,
      "@media (forced-colors: active)": roomForFocusRing,
    },
    padding,
    paddingBlockEnd: `calc(${spaceBelow} - ${roomForFocusRing})`,
    position: { default: "relative", "[data-sticky]": "sticky" },
    top: { default: null, "[data-sticky]": 0 },
    zIndex: 1000,
    "::before": {
      borderRadius: {
        default: "inherit",
        ":not([data-slot=dialog-content] > *)": "var(--modal-corner, 0) var(--modal-corner, 0) 0 0",
      },
      boxShadow: "var(--modal-edge, none)",
      content: "var(--modal-part-edge, none)",
      inset: 0,
      bottom: `-${clippedEdge}`,
      clipPath: `inset(0 0 ${clippedEdge})`,
      pointerEvents: "none",
      position: "absolute",
    },
  },
});

export type ModalHeaderProps = ElementProps<"header", typeof styles>;

const defaults = defaultsOf<ModalHeaderProps>("ModalHeader")({});

export function ModalHeader(rawProps: ModalHeaderProps) {
  const props = withDefaults(defaults, rawProps);
  const modal = useModal("Modal.Header");
  const { root } = createParts("ModalHeader", styles, props, {
    keep: ["children"],
    mod: () => ({ sticky: modal.stickyHeader() }),
    carried: modal.carried({ root: "header" }),
  });
  return <header {...root}>{props.children}</header>;
}

ModalHeader.classes = { root: stableClass("ModalHeader", "root") };
ModalHeader.extend = extend<ModalHeaderProps>;
ModalHeader.withProps = withProps(ModalHeader);
