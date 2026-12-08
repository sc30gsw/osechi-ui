import * as stylex from "@stylexjs/stylex";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { useTabs } from "#/src/tabs-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    borderBlockEndColor: tokens["--osechi-color-border"],
    borderBlockEndStyle: {
      default: "solid",
      '[data-orientation="vertical"]': "none",
    },
    borderBlockEndWidth: "1px",
    borderInlineEndColor: tokens["--osechi-color-border"],
    borderInlineEndStyle: {
      default: "none",
      '[data-orientation="vertical"]': "solid",
    },
    borderInlineEndWidth: "1px",
    display: "flex",
    flexDirection: {
      default: "row",
      '[data-orientation="vertical"]': "column",
    },
    flexWrap: "wrap",
    gap: tokens["--osechi-spacing-xs"],
    position: "relative",
  },
});

export type TabsListProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<TabsListProps>("TabsList")({});

export function TabsList(rawProps: TabsListProps) {
  const props = withDefaults(defaults, rawProps);
  const tabs = useTabs("Tabs.List");
  const { root } = tabs.behaviour.bind(
    createParts("TabsList", styles, props, { keep: ["children"] }),
    {
      root: { slot: "list", own: { onKeyDown: tabs.steps.onKeyDown } },
    },
  );
  return <div {...root}>{props.children}</div>;
}

TabsList.extend = extend<TabsListProps>;
TabsList.withProps = withProps(TabsList);
