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
    color: tokens["--osechi-color-muted"],
    cursor: "default",
    fontSize: tokens["--osechi-font-size-xs"],
    fontWeight: tokens["--osechi-font-weight-medium"],
    paddingBlock: "0.375rem 0.25rem",
    paddingInline: "0.625rem",
  },
});

export type MenuLabelProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<MenuLabelProps>("MenuLabel")({});

export function MenuLabel(rawProps: MenuLabelProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const menu = useMenu("Menu.Label");
  const { root } = createParts("MenuLabel", styles, props, {
    carried: menu.carried({ root: "label" }),
  });
  return <div {...root} />;
}

MenuLabel.classes = { root: stableClass("MenuLabel", "root") };
MenuLabel.extend = extend<MenuLabelProps>;
MenuLabel.withProps = withProps(MenuLabel);
