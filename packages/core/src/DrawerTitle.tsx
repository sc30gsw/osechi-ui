import * as stylex from "@stylexjs/stylex";
import { useDrawer } from "#/src/drawer-context.ts";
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

export type DrawerTitleProps = ElementProps<"h2", typeof styles>;

const defaults = defaultsOf<DrawerTitleProps>("DrawerTitle")({});

export function DrawerTitle(rawProps: DrawerTitleProps) {
  const props = withDefaults(defaults, rawProps);
  const drawer = useDrawer("Drawer.Title");
  const id = drawer.title.add(() => props.id);
  const { root } = drawer.behaviour.bind(
    createParts("DrawerTitle", styles, props, {
      keep: ["children"],
      own: {
        get id() {
          return id();
        },
      },
      carried: drawer.carried({ root: "title" }),
    }),
    { root: { slot: "title" } },
  );
  return <h2 {...root}>{props.children}</h2>;
}

DrawerTitle.classes = { root: stableClass("DrawerTitle", "root") };
DrawerTitle.extend = extend<DrawerTitleProps>;
DrawerTitle.withProps = withProps(DrawerTitle);
