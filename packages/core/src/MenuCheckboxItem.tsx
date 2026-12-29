import type { JSX } from "@solidjs/web";
import { untrack } from "solid-js";
import { CheckIcon } from "#/src/check-icon.tsx";
import { createAskedValue } from "#/src/asked-value.ts";
import {
  createMenuCheckItem,
  menuCheckItemKeys,
  type MenuCheckItemOwnProps,
  MenuCheckRow,
} from "#/src/menu-check-item.tsx";
import { useMenu, useMenuCheckboxGroup } from "#/src/menu-context.ts";
import { menuItemLook } from "#/src/menu-item-look.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { createShownValue } from "#/src/shown-value.ts";
import { stableClass } from "#/src/stable-class.ts";

export type MenuCheckboxItemProps = ElementProps<
  "button",
  typeof menuItemLook,
  MenuCheckItemOwnProps & {
    /** Whether the item is checked, over the values of its `Menu.CheckboxGroup`. Giving it makes the item controlled: it changes only when this does. */
    checked?: boolean;
    /** Whether an item in no group is checked at first, when no `checked` is given. */
    defaultChecked?: boolean;
    /** Called with the state that a press asks for. An item that has it leaves the values of its `Menu.CheckboxGroup` as they are. */
    onChange?: (checked: boolean) => void;
    /** What the item stands for in the values of its `Menu.CheckboxGroup`. */
    value?: string;
  }
>;

const defaults = defaultsOf<MenuCheckboxItemProps>("MenuCheckboxItem")({});

export function MenuCheckboxItem(rawProps: MenuCheckboxItemProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const menu = useMenu("Menu.CheckboxItem");
  const group = useMenuCheckboxGroup();
  const inGroup = () => (props.value === undefined ? null : group);
  const [checked, setChecked] = createShownValue<boolean>({
    value: () => props.checked ?? inGroup()?.has(props.value),
    defaultValue: () => props.defaultChecked,
    finalValue: false,
    onChange: (next) => props.onChange?.(next),
  });
  const asked = createAskedValue(checked, setChecked);
  const select = () =>
    untrack(() => {
      const value = props.value;
      if (value !== undefined && group !== null && props.onChange === undefined) group.press(value);
      else asked.ask(!asked.now());
    });
  const item = createMenuCheckItem(props, menu, { checked, select });
  const { root, part } = createParts("MenuCheckboxItem", menuItemLook, props, {
    keep: [...menuCheckItemKeys, "defaultChecked"],
    ...item.partsOptions,
  });
  return (
    <MenuCheckRow
      item={item}
      checked={checked()}
      role="menuitemcheckbox"
      root={root}
      part={part}
      icon={<CheckIcon size={10} />}
      given={props}
      menu={menu}
    />
  );
}

MenuCheckboxItem.classes = {
  root: stableClass("MenuCheckboxItem", "root"),
  indicator: stableClass("MenuCheckboxItem", "indicator"),
  label: stableClass("MenuCheckboxItem", "label"),
  section: stableClass("MenuCheckboxItem", "section"),
};
MenuCheckboxItem.extend = extend<MenuCheckboxItemProps>;
MenuCheckboxItem.withProps = withProps(MenuCheckboxItem);
