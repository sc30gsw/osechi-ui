import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createEffect } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { isGiven } from "#/src/is-given.ts";
import { useMenu } from "#/src/menu-context.ts";
import { createMenuKeys } from "#/src/menu-items.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import type { PlacedByPopover } from "#/src/placed-by-popover.ts";
import { usePopover } from "#/src/popover-context.ts";
import { PopoverDropdown } from "#/src/PopoverDropdown.tsx";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const ours = '[role="menu"]';
const sized = "[data-sized]";

const styles = stylex.create({
  root: {
    borderRadius: {
      default: null,
      [ours]: `var(--popover-radius, var(${defaultRadius.property}, min(2rem, calc(${tokens["--osechi-radius-2xl"]} + 0.375rem))))`,
    },
    fontFamily: tokens["--osechi-font-family"],
    minWidth: { default: "min(13.75rem, calc(100vw - 2rem))", [sized]: 0 },
    padding: { default: null, [ours]: "0.375rem" },
  },
  arrow: {},
});

export type MenuDropdownProps = ElementProps<"div", typeof styles, PlacedByPopover>;

const defaults = defaultsOf<MenuDropdownProps>("MenuDropdown")({});

export function MenuDropdown(rawProps: MenuDropdownProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const menu = useMenu("Menu.Dropdown");
  const popover = usePopover("Menu.Dropdown");
  const keys = createMenuKeys(menu.loop);
  createEffect(popover.opened, (opened) => {
    if (!opened) keys.forget();
  });
  const { root } = createParts("MenuDropdown", styles, props, {
    keep: ["children"],
    mod: () => ({ sized: isGiven(props.w) || menu.isSized() }),
    carried: menu.carried({ root: "dropdown", arrow: "arrow" }),
    wraps: ["root", "arrow"],
  });
  return (
    <PopoverDropdown
      data-autofocus={menu.focusesTheDropdown() ? "" : undefined}
      {...root}
      aria-orientation="vertical"
      data-menu-dropdown=""
      role="menu"
      tabindex={-1}
      w={props.w}
      onKeyDown={(event) => {
        callHandler(props.onKeyDown, event);
        keys.onKeyDown(event);
      }}
      onMouseEnter={(event) => {
        callHandler(props.onMouseEnter, event);
        menu.ask("dropdown-enter");
      }}
      onMouseLeave={(event) => {
        callHandler(props.onMouseLeave, event);
        menu.ask("dropdown-leave");
      }}
    >
      {props.children}
    </PopoverDropdown>
  );
}

MenuDropdown.classes = {
  root: stableClass("MenuDropdown", "root"),
  arrow: stableClass("MenuDropdown", "arrow"),
};
MenuDropdown.extend = extend<MenuDropdownProps>;
MenuDropdown.withProps = withProps(MenuDropdown);
