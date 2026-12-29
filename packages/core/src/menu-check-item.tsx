import type { JSX } from "@solidjs/web";
import { children, merge, Show } from "solid-js";
import type { OsechiColor } from "#/src/colors.ts";
import type { useMenu } from "#/src/menu-context.ts";
import { createMenuItem } from "#/src/menu-item-press.ts";
import { rendersSomething } from "#/src/renders-something.ts";

export type MenuCheckItemOwnProps = {
  /** The colour of the text, and of the ground under the pointer: a palette, a palette's shade or any CSS colour. */
  color?: OsechiColor;
  /** Whether a press on the item closes the Menu. It stays open unless this is on, whatever the Menu's `closeOnItemClick` says. */
  closeMenuOnClick?: boolean;
  /** The arrow keys pass over a disabled item, and a press on it does nothing. */
  disabled?: boolean;
  /** Drawn while the item is checked, in place of the Menu's `checkIcon`. */
  checkIcon?: JSX.Element;
  rightSection?: JSX.Element;
  /** The label. */
  children?: JSX.Element;
};

export const menuCheckItemKeys = [
  "checkIcon",
  "checked",
  "children",
  "closeMenuOnClick",
  "color",
  "disabled",
  "onChange",
  "rightSection",
  "value",
] as const;

export const menuCheckItemParts = {
  root: "item",
  indicator: "itemIndicator",
  label: "itemLabel",
  section: "itemSection",
} as const;

type MenuCheckItem = {
  readonly checked: () => boolean;
  readonly select: () => void;
};

type MenuCheckItemProps = MenuCheckItemOwnProps & Parameters<typeof createMenuItem>[0];

export function createMenuCheckItem(
  props: MenuCheckItemProps,
  menu: ReturnType<typeof useMenu>,
  { checked, select }: MenuCheckItem,
) {
  const item = createMenuItem(merge({ component: "button" }, props), menu, {
    select,
    closes: () => false,
  });
  return {
    ...item,
    partsOptions: {
      ...item.partsOptions,
      mod: () => ({ ...item.partsOptions.mod(), checked: checked() }),
      attributesOf: { indicator: () => ({ "data-checked": checked() ? "" : undefined }) },
      carried: menu.carried(menuCheckItemParts),
    },
  };
}

type MenuCheckRowProps = {
  readonly item: ReturnType<typeof createMenuCheckItem>;
  readonly checked: boolean;
  readonly role: "menuitemcheckbox" | "menuitemradio";
  readonly root: object;
  readonly part: (name: "indicator" | "label" | "section") => object;
  readonly icon: JSX.Element;
  readonly given: MenuCheckItemOwnProps;
  readonly menu: ReturnType<typeof useMenu>;
};

export function MenuCheckRow(props: MenuCheckRowProps): JSX.Element {
  const right = children(() => props.given.rightSection);
  const label = children(() => props.given.children);
  const hasRoom = () => props.menu.alignItemsLabels() !== "none" || props.checked;
  return (
    <Show when={props.item.firstLoad()}>
      <button
        {...props.root}
        {...props.item.onRoot()}
        role={props.role}
        aria-checked={props.checked ? "true" : "false"}
      >
        <Show when={hasRoom()}>
          <div {...props.part("indicator")}>
            <Show when={props.checked}>
              {props.given.checkIcon ?? props.menu.checkIcon() ?? props.icon}
            </Show>
          </div>
        </Show>
        <Show when={rendersSomething(label())}>
          <div {...props.part("label")} data-menu-item-label="">
            {label()}
          </div>
        </Show>
        <Show when={rendersSomething(right())}>
          <div {...props.part("section")} data-position="right">
            {right()}
          </div>
        </Show>
      </button>
    </Show>
  );
}
