import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createEffect, untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { isTextField } from "#/src/letter-search.ts";
import { endItemOf } from "#/src/menu-items.ts";
import { useMenubar, useMenubarMenu } from "#/src/menubar-context.ts";
import { menubarDropdownKey } from "#/src/menubar-states.ts";
import { MenuDropdown } from "#/src/MenuDropdown.tsx";
import { holdsAModifier } from "#/src/modifier-keys.ts";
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
import { stableClass } from "#/src/stable-class.ts";

const styles = stylex.create({ root: {}, arrow: {} });

export type MenubarDropdownProps = ElementProps<"div", typeof styles, PlacedByPopover>;

const defaults = defaultsOf<MenubarDropdownProps>("MenubarDropdown")({});

export function MenubarDropdown(rawProps: MenubarDropdownProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const menubar = useMenubar("Menubar.Dropdown");
  const menu = useMenubarMenu("Menubar.Dropdown");
  const popover = usePopover("Menubar.Dropdown");
  const wanted = () => {
    const focus = menubar.bar().wanted();
    return menu.opened() && focus?.menu === menu.index() ? focus : undefined;
  };
  createEffect(
    () => [menubar.bar(), wanted(), popover.floating.dropdown()] as const,
    ([bar, focus, dropdown]) => {
      if (focus === undefined || focus.on === "target" || dropdown === undefined) return;
      if (bar.isMet(focus)) return;
      const { on } = focus;
      let last = document.activeElement;
      const focusItem = () => {
        const item = endItemOf(dropdown, on);
        item?.focus();
        if (item === undefined || document.activeElement !== item) return;
        last = item;
        bar.meet(focus);
      };
      const stop = () => {
        items.disconnect();
        size.disconnect();
      };
      const shownAgain = () => {
        const { activeElement } = document;
        if (activeElement !== last && activeElement !== document.body) return stop();
        if (!bar.isMet(focus) || activeElement !== last) focusItem();
      };
      const items = new MutationObserver(shownAgain);
      const size = new ResizeObserver(shownAgain);
      focusItem();
      items.observe(dropdown, { childList: true, subtree: true });
      size.observe(dropdown);
      return stop;
    },
  );
  const keyPressed = (event: KeyboardEvent) => {
    menubar.staysOpen();
    const isTab = event.key === "Tab";
    if (!isTab && (event.defaultPrevented || isTextField(event.target) || holdsAModifier(event)))
      return;
    const bar = menubar.bar();
    const answer = menubarDropdownKey(menu.index(), event.key, bar.now(), menubar.layout());
    if (answer.prevents) event.preventDefault();
    bar.follow(answer);
  };
  const { root } = createParts("MenubarDropdown", styles, props, {
    keep: ["children"],
    wraps: ["root", "arrow"],
  });
  return (
    <MenuDropdown
      {...root}
      w={props.w}
      onKeyDown={(event) => {
        callHandler(props.onKeyDown, event);
        untrack(() => keyPressed(event));
      }}
      onMouseEnter={(event) => {
        callHandler(props.onMouseEnter, event);
        menubar.staysOpen();
      }}
      onMouseLeave={(event) => {
        callHandler(props.onMouseLeave, event);
        menubar.closesSoon();
      }}
    >
      {props.children}
    </MenuDropdown>
  );
}

MenubarDropdown.classes = {
  root: stableClass("MenubarDropdown", "root"),
  arrow: stableClass("MenubarDropdown", "arrow"),
};
MenubarDropdown.extend = extend<MenubarDropdownProps>;
MenubarDropdown.withProps = withProps(MenubarDropdown);
