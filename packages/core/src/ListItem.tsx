import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { children, Show } from "solid-js";
import { useList } from "#/src/list-context.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--list-inside-item": 1,
    "--list-item-align": { default: null, "[data-with-icon]": "center" },
    "--list-item-direction": { default: null, "[data-with-icon]": "row" },
    boxSizing: "border-box",
    lineHeight: { default: "var(--list-lh)", "[data-centered]": 1 },
    listStyle: { default: null, "[data-with-icon]": "none" },
    marginTop: { default: null, ":not(:first-of-type)": "var(--list-spacing, 0)" },
    whiteSpace: "normal",
  },
  itemWrapper: {
    alignItems: "var(--list-item-align, flex-start)",
    boxSizing: "border-box",
    display: "inline-flex",
    flexDirection: "var(--list-item-direction, column)",
    whiteSpace: "normal",
  },
  itemIcon: {
    boxSizing: "border-box",
    display: "inline-block",
    marginInlineEnd: tokens["--osechi-spacing-sm"],
    verticalAlign: "middle",
  },
  itemLabel: {
    boxSizing: "border-box",
  },
});

export type ListItemProps = ElementProps<
  "li",
  typeof styles,
  {
    /** Stands before the item in place of its marker, and of the `icon` of the List. */
    icon?: JSX.Element;
  }
>;

const defaults = defaultsOf<ListItemProps>("ListItem")({});

export function ListItem(rawProps: ListItemProps) {
  const props = withDefaults(defaults, rawProps);
  const list = useList("List.Item");
  const own = children(() => props.icon);
  const hasOwn = () => rendersSomething(own());
  const hasIcon = () => hasOwn() || list.hasIcon();
  const { root, part } = createParts("ListItem", styles, props, {
    keep: ["children", "icon"],
    mod: () => ({ withIcon: hasIcon(), centered: list.center() }),
    carried: list.item,
  });
  return (
    <li {...root}>
      <div {...part("itemWrapper")}>
        <Show when={hasIcon()}>
          <span {...part("itemIcon")}>{hasOwn() ? own() : list.icon()}</span>
        </Show>
        <span {...part("itemLabel")}>{props.children}</span>
      </div>
    </li>
  );
}

ListItem.classes = {
  root: stableClass("ListItem", "root"),
  itemWrapper: stableClass("ListItem", "itemWrapper"),
  itemIcon: stableClass("ListItem", "itemIcon"),
  itemLabel: stableClass("ListItem", "itemLabel"),
};
ListItem.extend = extend<ListItemProps>;
ListItem.withProps = withProps(ListItem);
