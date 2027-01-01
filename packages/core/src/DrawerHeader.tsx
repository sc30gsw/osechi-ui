import * as stylex from "@stylexjs/stylex";
import { dialogHeaderLook } from "#/src/dialog-header-look.ts";
import { useDrawer } from "#/src/drawer-context.ts";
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

const own = stylex.create({
  root: {
    position: { default: null, "[data-sticky]": "sticky" },
  },
});

const styles = withSharedLook(dialogHeaderLook, own);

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
