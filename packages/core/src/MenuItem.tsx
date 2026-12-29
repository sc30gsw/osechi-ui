import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { children, Show } from "solid-js";
import type { OsechiColor } from "#/src/colors.ts";
import { useMenu } from "#/src/menu-context.ts";
import { menuItemLook } from "#/src/menu-item-look.ts";
import { createMenuItem } from "#/src/menu-item-press.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const own = stylex.create({
  root: {},
  indicator: {},
  label: {},
  section: {},
  body: { flexGrow: 1, minWidth: 0 },
  description: {
    backgroundColor: "transparent",
    color: "var(--menu-item-description-color)",
    fontSize: tokens["--osechi-font-size-xs"],
    lineHeight: 1.4,
  },
});

const styles = withSharedLook(menuItemLook, own);

export type MenuItemProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** The colour of the text, and of the ground under the pointer: a palette, a palette's shade or any CSS colour. */
    color?: OsechiColor;
    /** Whether a press on the item closes the Menu, over the Menu's `closeOnItemClick`. */
    closeMenuOnClick?: boolean;
    /** Text under the label. */
    description?: JSX.Element;
    /** The arrow keys pass over a disabled item, and a press on it does nothing. */
    disabled?: boolean;
    leftSection?: JSX.Element;
    rightSection?: JSX.Element;
    /** The label. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<MenuItemProps>("MenuItem")({ component: "button" });

export function MenuItem<T extends ValidComponent = "button">(props: MenuItemProps<T>): JSX.Element;
export function MenuItem(props: MenuItemProps): JSX.Element;
export function MenuItem(rawProps: MenuItemProps) {
  const props = withDefaults(defaults, rawProps);
  const menu = useMenu("Menu.Item");
  const left = children(() => props.leftSection);
  const right = children(() => props.rightSection);
  const description = children(() => props.description);
  const label = children(() => props.children);
  const { firstLoad, onRoot, partsOptions } = createMenuItem(props, menu, {
    closes: () => menu.closeOnItemClick(),
  });
  const { root, part } = createParts("MenuItem", styles, props, {
    keep: [
      "children",
      "closeMenuOnClick",
      "color",
      "description",
      "disabled",
      "leftSection",
      "rightSection",
    ],
    ...partsOptions,
    carried: menu.carried({
      root: "item",
      body: "itemBody",
      description: "itemDescription",
      indicator: "itemIndicator",
      label: "itemLabel",
      section: "itemSection",
    }),
  });
  const Root = dynamic(() => props.renderRoot ?? props.component);
  const placeholder = part("indicator");
  const Label = () => (
    <Show when={rendersSomething(label())}>
      <div {...part("label")} data-menu-item-label="">
        {label()}
      </div>
    </Show>
  );
  return (
    <Show when={firstLoad()}>
      <Root {...root} {...onRoot()} role="menuitem">
        <Show when={menu.alignItemsLabels() === "all"}>
          <div {...placeholder} data-placeholder="" />
        </Show>
        <Show when={rendersSomething(left())}>
          <div {...part("section")} data-position="left">
            {left()}
          </div>
        </Show>
        <Show when={rendersSomething(description())} fallback={<Label />}>
          <div {...part("body")}>
            <Label />
            <div {...part("description")}>{description()}</div>
          </div>
        </Show>
        <Show when={rendersSomething(right())}>
          <div {...part("section")} data-position="right">
            {right()}
          </div>
        </Show>
      </Root>
    </Show>
  );
}

MenuItem.classes = {
  root: stableClass("MenuItem", "root"),
  body: stableClass("MenuItem", "body"),
  description: stableClass("MenuItem", "description"),
  indicator: stableClass("MenuItem", "indicator"),
  label: stableClass("MenuItem", "label"),
  section: stableClass("MenuItem", "section"),
};
MenuItem.extend = extend<MenuItemProps>;
const generic: <T extends ValidComponent = "button">(props: MenuItemProps<T>) => JSX.Element =
  MenuItem;
MenuItem.withProps = withProps(generic);
