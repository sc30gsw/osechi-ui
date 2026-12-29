import type { JSX } from "@solidjs/web";
import { createMemo, latest, untrack } from "solid-js";
import { RadioIcon } from "#/src/radio-icon.tsx";
import {
  createMenuCheckItem,
  menuCheckItemKeys,
  type MenuCheckItemOwnProps,
  MenuCheckRow,
} from "#/src/menu-check-item.tsx";
import { useMenu, useMenuRadioGroup } from "#/src/menu-context.ts";
import { menuItemLook } from "#/src/menu-item-look.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";

export type MenuRadioItemProps = ElementProps<
  "button",
  typeof menuItemLook,
  MenuCheckItemOwnProps & {
    /** What the item stands for in its `Menu.RadioGroup`, which checks the item whose value it holds. */
    value: string;
    /** Whether the item is checked, over the value of its `Menu.RadioGroup`. */
    checked?: boolean;
    /** Called with the `value` when a press asks for the item, and not while it is checked. An item that has it leaves the value of its `Menu.RadioGroup` as it is. */
    onChange?: (value: string) => void;
  }
>;

const defaults = defaultsOf<MenuRadioItemProps>("MenuRadioItem")({});

export function MenuRadioItem(rawProps: MenuRadioItemProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const menu = useMenu("Menu.RadioItem");
  const group = useMenuRadioGroup();
  const checked = createMemo(() => props.checked ?? group?.has(props.value) ?? false);
  const select = () =>
    untrack(() => {
      if (latest(checked)) return;
      if (props.onChange === undefined) group?.press(props.value);
      else props.onChange(props.value);
    });
  const item = createMenuCheckItem(props, menu, { checked, select });
  const { root, part } = createParts("MenuRadioItem", menuItemLook, props, {
    keep: menuCheckItemKeys,
    ...item.partsOptions,
  });
  return (
    <MenuCheckRow
      item={item}
      checked={checked()}
      role="menuitemradio"
      root={root}
      part={part}
      icon={<RadioIcon size={8} />}
      given={props}
      menu={menu}
    />
  );
}

MenuRadioItem.classes = {
  root: stableClass("MenuRadioItem", "root"),
  indicator: stableClass("MenuRadioItem", "indicator"),
  label: stableClass("MenuRadioItem", "label"),
  section: stableClass("MenuRadioItem", "section"),
};
MenuRadioItem.extend = extend<MenuRadioItemProps>;
MenuRadioItem.withProps = withProps(MenuRadioItem);
