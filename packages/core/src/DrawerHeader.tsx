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
    justifyContent: "space-between",
    padding,
    paddingBlockEnd: `calc(${padding} / 2 - ${roomForFocusRing})`,
    flex: "0 0 auto",
    position: { default: null, "[data-sticky]": "sticky" },
    top: { default: null, "[data-sticky]": 0 },
    zIndex: 1000,
  },
});

export type DrawerHeaderProps = ElementProps<"header", typeof styles>;

const defaults = defaultsOf<DrawerHeaderProps>("DrawerHeader")({});

export function DrawerHeader(rawProps: DrawerHeaderProps) {
  const props = withDefaults(defaults, rawProps);
  const drawer = useDrawer("Drawer.Header");
  const { root } = createParts("DrawerHeader", styles, props, {
    keep: ["children"],
    mod: () => ({ sticky: drawer.stickyHeader() }),
    carried: drawer.carried({ root: "header" }),
  });
  return <header {...root}>{props.children}</header>;
}

DrawerHeader.classes = { root: stableClass("DrawerHeader", "root") };
DrawerHeader.extend = extend<DrawerHeaderProps>;
DrawerHeader.withProps = withProps(DrawerHeader);
