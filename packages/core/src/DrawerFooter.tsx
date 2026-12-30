import * as stylex from "@stylexjs/stylex";
import { dialogFooterLook } from "#/src/dialog-footer-look.ts";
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

const styles = withSharedLook(dialogFooterLook, own);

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
