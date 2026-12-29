import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { useMenu } from "#/src/menu-context.ts";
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
    backgroundColor: tokens["--osechi-color-separator"],
    height: "1px",
    marginBlock: "0.25rem",
    marginInline: "3%",
  },
});

export type MenuDividerProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<MenuDividerProps>("MenuDivider")({});

export function MenuDivider(rawProps: MenuDividerProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const menu = useMenu("Menu.Divider");
  const { root } = createParts("MenuDivider", styles, props, {
    carried: menu.carried({ root: "divider" }),
    own: { role: "separator" },
  });
  return <div {...root} />;
}

MenuDivider.classes = { root: stableClass("MenuDivider", "root") };
MenuDivider.extend = extend<MenuDividerProps>;
MenuDivider.withProps = withProps(MenuDivider);
