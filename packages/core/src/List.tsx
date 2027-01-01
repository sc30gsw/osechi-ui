import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { createMemo } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { ListContext } from "#/src/list-context.ts";
import { ListRoot } from "#/src/list-root.tsx";
import { listVariables } from "#/src/List.variables.ts";
import { ListItem } from "#/src/ListItem.tsx";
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
import type { VariableProp } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    "--list-fz": tokens["--osechi-font-size-md"],
    "--list-lh": tokens["--osechi-line-height-md"],
    "--list-marker-gap": { default: "1.5rem", '[data-type="none"]': "0px" },
    boxSizing: "border-box",
    fontSize: "var(--list-fz)",
    lineHeight: "var(--list-lh)",
    listStylePosition: "outside",
    margin: 0,
    marginTop: "calc(var(--list-spacing, 0px) * var(--list-inside-item, 0))",
    padding: 0,
    paddingInlineStart: {
      default: "var(--list-marker-gap)",
      "[data-with-padding]": `calc(var(--list-marker-gap) + ${tokens["--osechi-spacing-md"]})`,
    },
  },
});

export type ListProps = ElementProps<
  "ul",
  typeof styles,
  {
    /** `ordered` renders an `ol`, whose items are numbered. Switching it replaces the element. */
    type?: "ordered" | "unordered";
    /** The number of the first item of an `ordered` list. */
    start?: number;
    /** Numbers the items of an `ordered` list down instead of up. The items keep their order. */
    reversed?: boolean;
    /** The marker of the items, as in CSS `list-style-type`, over the one of `type` and of `style`. */
    listStyleType?: JSX.CSSProperties["list-style-type"];
    /** Stands before each item that has none of its own, in place of its marker: text, a number, or a function List calls for each of them. A function that returns nothing still takes the markers away: give `undefined` to keep them. */
    icon?: string | number | boolean | null | (() => JSX.Element);
    /** Gives the items a line height of 1. */
    center?: boolean;
    /** The space between the items: a key of the `spacing` scale, a number of pixels or any CSS length. A list inside takes it too, above its first item as well, unless it gives its own. */
    spacing?: VariableProp<typeof listVariables, "list-spacing">;
    /** The font size and its line height: a key of both scales, a number of pixels or a CSS length. */
    size?: VariableProp<typeof listVariables, "list-fz">;
    /** Sets the list further in, for a list inside another. */
    withPadding?: boolean;
  },
  "item" | "itemWrapper" | "itemIcon" | "itemLabel"
>;

const defaults = defaultsOf<ListProps>(listVariables)({ type: "unordered" });

const rootVariables = rootVariablesOf(listVariables, defaults, {
  variables: { "list-fz": "size", "list-lh": (props) => props.size, "list-spacing": "spacing" },
});

export function List(rawProps: ListProps) {
  const props = withDefaults(defaults, rawProps);
  const icon = createMemo(() => props.icon);
  const hasIcon = () => rendersSomething(icon());
  const { root } = createParts(listVariables, styles, props, {
    keep: [
      "center",
      "children",
      "icon",
      "listStyleType",
      "reversed",
      "start",
      "type",
      "withPadding",
    ],
    own: {
      get reversed() {
        return props.reversed;
      },
      get start() {
        return props.start;
      },
    },
    ...rootVariables,
    mod: () => [
      sizeMod(props.size),
      { type: hasIcon() ? "none" : props.listStyleType, withPadding: props.withPadding },
    ],
    winningStyle: () => ({ "list-style-type": props.listStyleType }),
  });
  const context = {
    center: () => props.center,
    hasIcon,
    icon: () => {
      const given = icon();
      return typeof given === "function" ? given() : given;
    },
    item: {
      component: "List",
      from: props,
      parts: {
        root: "item",
        itemWrapper: "itemWrapper",
        itemIcon: "itemIcon",
        itemLabel: "itemLabel",
      },
      theme: useTheme(),
      passesUnstyled: true,
    },
  };
  return (
    <ListRoot type={props.type} root={root}>
      <ListContext value={context}>{props.children}</ListContext>
    </ListRoot>
  );
}

List.Item = ListItem;

List.classes = {
  root: stableClass("List", "root"),
  item: stableClass("List", "item"),
  itemWrapper: stableClass("List", "itemWrapper"),
  itemIcon: stableClass("List", "itemIcon"),
  itemLabel: stableClass("List", "itemLabel"),
};
List.varsResolver = varsResolverOf(listVariables, defaults, rootVariables);
List.extend = extend<ListProps>;
List.withProps = withProps(List);
