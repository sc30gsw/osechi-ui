import * as stylex from "@stylexjs/stylex";
import { useDrawer } from "#/src/drawer-context.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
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
    alignItems: "center",
    backgroundColor: tokens["--osechi-color-overlay"],
    display: "flex",
    fontFamily: tokens["--osechi-font-family"],
    gap: tokens["--osechi-spacing-xs"],
    justifyContent: "flex-end",
    marginBlockStart: "auto",
    padding,
    paddingBlockStart: `calc(1.25rem - ${roomForFocusRing})`,
    flex: "0 0 auto",
    position: { default: null, "[data-sticky]": "sticky" },
    bottom: { default: null, "[data-sticky]": 0 },
    zIndex: 1000,
  },
});

export type DrawerFooterProps = ElementProps<"footer", typeof styles>;

const defaults = defaultsOf<DrawerFooterProps>("DrawerFooter")({});

export function DrawerFooter(rawProps: DrawerFooterProps) {
  const props = withDefaults(defaults, rawProps);
  const drawer = useDrawer("Drawer.Footer");
  const { root } = createParts("DrawerFooter", styles, props, {
    keep: ["children"],
    mod: () => ({ sticky: drawer.stickyFooter() }),
    carried: drawer.carried({ root: "footer" }),
  });
  return <footer {...root}>{props.children}</footer>;
}

DrawerFooter.classes = { root: stableClass("DrawerFooter", "root") };
DrawerFooter.extend = extend<DrawerFooterProps>;
DrawerFooter.withProps = withProps(DrawerFooter);
