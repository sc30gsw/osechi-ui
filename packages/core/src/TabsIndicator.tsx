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
import { tabsLengths, tabsShape } from "#/src/tabs-shape.stylex.ts";
import { useTabs } from "#/src/tabs-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const underline = '[data-variant="default"]';
const pills = '[data-variant="pills"]';
const lineAt = {
  blockStart: '[data-line="block-start"]',
  blockEnd: '[data-line="block-end"]',
  inlineStart: '[data-line="inline-start"]',
  inlineEnd: '[data-line="inline-end"]',
} as const;

const styles = stylex.create({
  root: {
    backgroundColor: {
      default: "transparent",
      '[data-variant="pills"]': tabsColors.pill,
    },
    borderColor: {
      default: tabsColors.line,
      '[data-variant="pills"]': "transparent",
    },
    borderStyle: "solid",
    borderBlockEndWidth: { default: 0, [`${underline}${lineAt.blockEnd}`]: tabsLengths.line },
    borderBlockStartWidth: { default: 0, [`${underline}${lineAt.blockStart}`]: tabsLengths.line },
    borderInlineEndWidth: { default: 0, [`${underline}${lineAt.inlineEnd}`]: tabsLengths.line },
    borderInlineStartWidth: {
      default: 0,
      [`${underline}${lineAt.inlineStart}`]: tabsLengths.line,
    },
    borderRadius: { default: 0, [pills]: tabsShape.radius },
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
