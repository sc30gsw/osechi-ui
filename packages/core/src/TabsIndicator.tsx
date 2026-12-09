import * as stylex from "@stylexjs/stylex";
import { onSettled } from "solid-js";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { primaryColors } from "#/src/primary-colors.stylex.ts";
import { useTabs } from "#/src/tabs-context.ts";

const styles = stylex.create({
  root: {
    borderBlockEndColor: primaryColors["6"],
    borderBlockEndStyle: {
      default: "solid",
      '[data-orientation="vertical"]': "none",
    },
    borderBlockEndWidth: "0.125rem",
    borderInlineEndColor: primaryColors["6"],
    borderInlineEndStyle: {
      default: "none",
      '[data-orientation="vertical"]': "solid",
    },
    borderInlineEndWidth: "0.125rem",
    boxSizing: "border-box",
    height: "var(--active-tab-height)",
    left: "var(--active-tab-left)",
    opacity: {
      default: 0,
      "[data-visible]": 1,
    },
    pointerEvents: "none",
    position: "absolute",
    top: "var(--active-tab-top)",
    transitionDuration: "200ms",
    transitionProperty: {
      default: "left, top, width, height",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    width: "var(--active-tab-width)",
  },
});

export type TabsIndicatorProps = ElementProps<"span", typeof styles>;

const defaults = defaultsOf<TabsIndicatorProps>("TabsIndicator")({});

export function TabsIndicator(rawProps: TabsIndicatorProps) {
  const props = withDefaults(defaults, rawProps);
  const tabs = useTabs("Tabs.Indicator");
  onSettled(() => tabs.indicate());
  const { root } = tabs.behaviour.bind(
    createParts("TabsIndicator", styles, props, { keep: ["children"], sdkWritesStyle: true }),
    { root: { slot: "indicator" } },
  );
  return <span {...root}>{props.children}</span>;
}

TabsIndicator.extend = extend<TabsIndicatorProps>;
TabsIndicator.withProps = withProps(TabsIndicator);
