import type { JSX } from "@solidjs/web";
import { merge } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { useMenu } from "#/src/menu-context.ts";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";
import { usePopover } from "#/src/popover-context.ts";
import {
  PopoverTarget,
  type PopoverTargetChildProps,
  type PopoverTargetProps,
} from "#/src/popover-target.tsx";

/** @public */
export type MenuTargetChildProps = PopoverTargetChildProps & {
  readonly onClick: (event: MouseEvent) => void;
  readonly onMouseEnter: (event: MouseEvent) => void;
  readonly onMouseLeave: (event: MouseEvent) => void;
  readonly "data-expanded": "true" | undefined;
};

/** @public */
export type MenuTargetProps = Omit<PopoverTargetProps, "children" | "popupType"> & {
  /** The element that opens the Menu, or a function that is given its props and spreads them on the element it returns. */
  children: JSX.Element | ((props: MenuTargetChildProps) => JSX.Element);
};

const defaults = defaultsOf<MenuTargetProps>("MenuTarget")({});

/** @public */
export function MenuTarget(rawProps: MenuTargetProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const menu = useMenu("Menu.Target");
  const popover = usePopover("Menu.Target");
  const given = merge(props, {
    onClick: (event: MouseEvent) => {
      callHandler(props.onClick, event);
      menu.ask("target-press");
    },
    onMouseEnter: (event: MouseEvent) => {
      callHandler(props.onMouseEnter, event);
      menu.ask("target-enter");
    },
    onMouseLeave: (event: MouseEvent) => {
      callHandler(props.onMouseLeave, event);
      menu.ask("target-leave");
    },
    get "data-expanded"() {
      return popover.opened() ? "true" : undefined;
    },
  });
  return <PopoverTarget {...(given as PopoverTargetProps)} popupType="menu" />;
}

MenuTarget.extend = extend<MenuTargetProps>;
MenuTarget.withProps = withProps(MenuTarget);
