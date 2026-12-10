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
import { tabsColors } from "#/src/tabs-colors.stylex.ts";
import { useTabs } from "#/src/tabs-context.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const line = "0.125rem";
const underline = '[data-variant="default"]';
const pills = '[data-variant="pills"]';
const vertical = '[data-orientation="vertical"]';
const right = '[data-placement="right"]';
const inverted = "[data-inverted]";

const styles = stylex.create({
  root: {
    backgroundColor: {
      default: "transparent",
      '[data-variant="pills"]': tabsColors.pill,
    },
    borderBlockEndColor: {
      default: tabsColors.line,
      '[data-variant="pills"]': "transparent",
    },
    borderBlockEndStyle: "solid",
    borderBlockEndWidth: {
      default: 0,
      [underline]: { default: line, [vertical]: 0, [inverted]: 0 },
    },
    borderBlockStartColor: {
      default: tabsColors.line,
      '[data-variant="pills"]': "transparent",
    },
    borderBlockStartStyle: "solid",
    borderBlockStartWidth: {
      default: 0,
      [underline]: { default: 0, [inverted]: line },
    },
    borderInlineEndColor: {
      default: tabsColors.line,
      '[data-variant="pills"]': "transparent",
    },
    borderInlineEndStyle: "solid",
    borderInlineEndWidth: {
      default: 0,
      [underline]: { default: 0, [right]: line },
    },
    borderInlineStartColor: {
      default: tabsColors.line,
      '[data-variant="pills"]': "transparent",
    },
    borderInlineStartStyle: "solid",
    borderInlineStartWidth: {
      default: 0,
      [underline]: { default: 0, [vertical]: { default: line, [right]: 0 } },
    },
    borderRadius: {
      default: 0,
      [pills]: `var(--tabs-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]}))`,
    },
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
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: {
      default: "left, top, width, height",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    width: "var(--active-tab-width)",
    zIndex: 0,
  },
});

export type TabsIndicatorProps = ElementProps<"span", typeof styles>;

const defaults = defaultsOf<TabsIndicatorProps>("TabsIndicator")({});

export function TabsIndicator(rawProps: TabsIndicatorProps) {
  const props = withDefaults(defaults, rawProps);
  const tabs = useTabs("Tabs.Indicator");
  onSettled(() => tabs.indicate());
  const { root } = tabs.behaviour.bind(
    createParts("TabsIndicator", styles, props, {
      keep: ["children"],
      sdkWritesStyle: true,
      mod: tabs.look,
    }),
    { root: { slot: "indicator" } },
  );
  return <span {...root}>{props.children}</span>;
}

TabsIndicator.extend = extend<TabsIndicatorProps>;
TabsIndicator.withProps = withProps(TabsIndicator);
