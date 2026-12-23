import * as stylex from "@stylexjs/stylex";
import { onSettled } from "solid-js";
import { tabsIndicator } from "#/src/headless.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { tabsColors } from "#/src/tabs-colors.stylex.ts";
import { tabsLengths, tabsRadius } from "#/src/tabs-shape.stylex.ts";
import {
  lookAttributes,
  type TabsLineSelectors,
  type TabsVariantSelectors,
  useTabs,
} from "#/src/tabs-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const variant = {
  default: '[data-variant="default"]',
  outline: '[data-variant="outline"]',
  pills: '[data-variant="pills"]',
} as const satisfies TabsVariantSelectors;
const lineAt = {
  "block-start": '[data-line="block-start"]',
  "block-end": '[data-line="block-end"]',
  "inline-start": '[data-line="inline-start"]',
  "inline-end": '[data-line="inline-end"]',
} as const satisfies TabsLineSelectors;

const styles = stylex.create({
  root: {
    backgroundColor: {
      default: "transparent",
      [variant.pills]: tabsColors.pill,
    },
    borderColor: {
      default: tabsColors.line,
      [variant.pills]: "transparent",
    },
    borderStyle: "solid",
    borderBlockEndWidth: {
      default: 0,
      [`${variant.default}${lineAt["block-end"]}`]: tabsLengths.line,
    },
    borderBlockStartWidth: {
      default: 0,
      [`${variant.default}${lineAt["block-start"]}`]: tabsLengths.line,
    },
    borderInlineEndWidth: {
      default: 0,
      [`${variant.default}${lineAt["inline-end"]}`]: tabsLengths.line,
    },
    borderInlineStartWidth: {
      default: 0,
      [`${variant.default}${lineAt["inline-start"]}`]: tabsLengths.line,
    },
    borderRadius: { default: 0, [variant.pills]: tabsRadius.pill },
    boxSizing: "border-box",
    height: "var(--active-tab-height)",
    left: "var(--active-tab-left)",
    opacity: {
      default: 0,
      "[data-visible]": { default: 1, "[data-self-marked]": 0 },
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

const indicatorMeasures = [
  "--active-tab-left",
  "--active-tab-right",
  "--active-tab-top",
  "--active-tab-bottom",
  "--active-tab-width",
  "--active-tab-height",
] as const;

const defaults = defaultsOf<TabsIndicatorProps>("TabsIndicator")({});

export function TabsIndicator(rawProps: TabsIndicatorProps) {
  const props = withDefaults(defaults, rawProps);
  const tabs = useTabs("Tabs.Indicator");
  tabs.behaviour.use(tabsIndicator);
  onSettled(() => tabs.indicate());
  const { root } = tabs.behaviour.bind(
    createParts("TabsIndicator", styles, props, {
      keep: ["children"],
      mod: () => [lookAttributes(tabs.look()), { "self-marked": tabs.selectedTabDrawsOwnMark() }],
      carried: tabs.carried({}),
    }),
    { root: { slot: "indicator", measures: indicatorMeasures } },
  );
  return <span {...root}>{props.children}</span>;
}

TabsIndicator.extend = extend<TabsIndicatorProps>;
TabsIndicator.withProps = withProps(TabsIndicator);
