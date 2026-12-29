import { createMemo, latest, untrack } from "solid-js";
import { buttonAttributes, buttonType, disabledMark } from "#/src/button-behaviour.ts";
import { callHandler } from "#/src/call-handler.ts";
import type { ColorOption, OsechiColor } from "#/src/colors.ts";
import { isGiven } from "#/src/is-given.ts";
import { keepsTheFocus } from "#/src/keeps-the-focus.ts";
import type { useMenu } from "#/src/menu-context.ts";

type MenuItemState = Parameters<typeof disabledMark>[0] &
  Parameters<typeof buttonType>[0] & {
    readonly "aria-disabled"?: unknown;
    readonly closeMenuOnClick?: boolean;
    readonly color?: OsechiColor;
    readonly disabled?: boolean;
    readonly onMouseDown?: unknown;
  };

type MenuItemPress = {
  readonly select?: () => void;
  readonly closes: () => boolean;
};

export function createMenuItem(
  props: MenuItemState,
  menu: ReturnType<typeof useMenu>,
  { select, closes }: MenuItemPress,
) {
  const color = {
    variants: [],
    get default() {
      return menu.variant() === "filled" ? ("filled" as const) : ("subtle" as const);
    },
  } satisfies ColorOption;
  const isOff = () =>
    disabledMark(props) !== undefined || String(props["aria-disabled"]) === "true";
  const press = createMemo(() => ({ closes: props.closeMenuOnClick ?? closes() }));
  const onClick = (event: MouseEvent) => {
    if (untrack(isOff)) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    callHandler(props.onClick, event);
    select?.();
    if (untrack(() => latest(press).closes)) menu.ask("item-press");
  };
  const onMouseDown = keepsTheFocus(() => props.onMouseDown);
  return {
    firstLoad: press,
    partsOptions: {
      color,
      mod: () => ({ disabled: disabledMark(props), "with-color": isGiven(props.color) }),
      fallback: {
        "aria-disabled": () => (disabledMark(props) === undefined ? undefined : ("true" as const)),
      },
    },
    onRoot: () => ({
      ...buttonAttributes(props, buttonType(props), { disabled: props.disabled }),
      "data-menu-item": "",
      tabindex: menu.itemTabIndex(),
      onClick,
      onMouseDown,
    }),
  };
}
