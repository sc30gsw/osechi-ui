import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { Show, untrack } from "solid-js";
import { CheckIcon } from "#/src/check-icon.tsx";
import { createAskedValue } from "#/src/asked-value.ts";
import {
  createMenuCheckItem,
  MenuCheckItemContent,
  menuCheckItemKeys,
  type MenuCheckItemOwnProps,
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
import { createOnceLoaded } from "#/src/options-once-loaded.ts";
import { createShownValue } from "#/src/shown-value.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";

const own = stylex.create({ root: {}, indicator: {}, label: {}, section: {} });

const styles = withSharedLook(menuItemLook, own);

export type MenuCheckboxItemProps = ElementProps<
  "button",
  typeof styles,
  MenuCheckItemOwnProps & {
    /** Whether the item is checked, over the values of its `Menu.CheckboxGroup`. Giving it makes the item controlled: it changes only when this does. */
    checked?: boolean;
    /** Whether an item in no group is checked at first, when no `checked` is given. It starts from this again each time the Menu opens, unless the Menu has `keepMounted`. */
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
  const loaded = createOnceLoaded(() => props.defaultChecked);
  return (
    <Show when={loaded()}>
      <LoadedItem {...props} />
    </Show>
  );
}

function LoadedItem(props: MenuCheckboxItemProps): JSX.Element {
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
  const { firstLoad, onRoot, partsOptions } = createMenuCheckItem(props, menu, {
    checked,
    select,
  });
  const { root, part } = createParts("MenuCheckboxItem", styles, props, {
    keep: [...menuCheckItemKeys, "defaultChecked"],
    ...partsOptions,
  });
  return (
    <Show when={firstLoad()}>
      <button {...root} {...onRoot()} role="menuitemcheckbox">
        <MenuCheckItemContent
          checked={checked()}
          part={part}
          icon={<CheckIcon size={10} />}
          given={props}
          menu={menu}
        />
      </button>
    </Show>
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
