import * as stylex from "@stylexjs/stylex";
import { onSettled, Show, useContext } from "solid-js";
import { tabsIndicator } from "#/src/headless.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { tabMeasures } from "#/src/place-over-tab.ts";
import { tabsColors } from "#/src/tabs-colors.stylex.ts";
import { tabsLengths, tabsRadius } from "#/src/tabs-shape.stylex.ts";
import {
  lookAttributes,
  type TabsLineSelectors,
  TabsMarkSource,
  type TabsOpenSelectors,
  type TabsVariantSelectors,
  useTabs,
} from "#/src/tabs-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const variant = {
  default: '[data-variant="default"]',
  outline: '[data-variant="outline"]',
  pills: '[data-variant="pills"]',
  inset: '[data-variant="inset"]',
  "pill-compact": '[data-variant="pill-compact"]',
  contained: '[data-variant="contained"]',
  enclosed: '[data-variant="enclosed"]',
} as const satisfies TabsVariantSelectors;
const lineAt = {
  "block-start": '[data-line="block-start"]',
  "block-end": '[data-line="block-end"]',
  "inline-start": '[data-line="inline-start"]',
  "inline-end": '[data-line="inline-end"]',
} as const satisfies TabsLineSelectors;
const openAt = {
  "block-start": '[data-open="block-start"]',
  "block-end": '[data-open="block-end"]',
  "inline-start": '[data-open="inline-start"]',
  "inline-end": '[data-open="inline-end"]',
} as const satisfies TabsOpenSelectors;

const styles = stylex.create({
  root: {
    backgroundColor: {
      default: "transparent",
      [variant.outline]: tokens["--osechi-color-surface"],
      [variant.pills]: tabsColors.pill,
      [variant["pill-compact"]]: tabsColors.compactPill,
      [variant.contained]: tokens["--osechi-color-segment"],
      [variant.enclosed]: tokens["--osechi-color-surface"],
    },
    borderColor: {
      default: tabsColors.line,
      [variant.outline]: tokens["--osechi-color-border"],
      [variant.pills]: "transparent",
      [variant.inset]: "transparent",
      [variant["pill-compact"]]: "transparent",
      [variant.contained]: "transparent",
      [variant.enclosed]: tokens["--osechi-color-border"],
    },
    borderBlockEndColor: { default: null, [openAt["block-end"]]: "transparent" },
    borderBlockStartColor: {
      default: null,
      [openAt["block-start"]]: "transparent",
    },
    borderInlineEndColor: {
      default: null,
      [openAt["inline-end"]]: "transparent",
    },
    borderInlineStartColor: {
      default: null,
      [openAt["inline-start"]]: "transparent",
    },
    borderStyle: "solid",
    borderBlockEndWidth: {
      default: 0,
      [variant.outline]: tabsLengths.edge,
      [variant.enclosed]: tabsLengths.edge,
      [`${variant.default}${lineAt["block-end"]}`]: tabsLengths.line,
    },
    borderBlockStartWidth: {
      default: 0,
      [variant.outline]: tabsLengths.edge,
      [variant.enclosed]: tabsLengths.edge,
      [`${variant.default}${lineAt["block-start"]}`]: tabsLengths.line,
    },
    borderInlineEndWidth: {
      default: 0,
      [variant.outline]: tabsLengths.edge,
      [variant.enclosed]: tabsLengths.edge,
      [`${variant.default}${lineAt["inline-end"]}`]: tabsLengths.line,
    },
    borderInlineStartWidth: {
      default: 0,
      [variant.outline]: tabsLengths.edge,
      [variant.enclosed]: tabsLengths.edge,
      [`${variant.default}${lineAt["inline-start"]}`]: tabsLengths.line,
    },
    borderRadius: {
      default: 0,
      [variant.outline]: tabsRadius.pill,
      [variant.pills]: tabsRadius.pill,
      [variant["pill-compact"]]: tabsRadius.pill,
      [variant.contained]: tabsRadius.pill,
      [variant.enclosed]: tabsRadius.card,
    },
    borderStartStartRadius: {
      default: null,
      [openAt["block-start"]]: 0,
      [openAt["inline-start"]]: 0,
    },
    borderStartEndRadius: {
      default: null,
      [openAt["block-start"]]: 0,
      [openAt["inline-end"]]: 0,
    },
    borderEndStartRadius: {
      default: null,
      [openAt["block-end"]]: 0,
      [openAt["inline-start"]]: 0,
    },
    borderEndEndRadius: {
      default: null,
      [openAt["block-end"]]: 0,
      [openAt["inline-end"]]: 0,
    },
    boxShadow: {
      default: null,
      [variant.pills]: tokens["--osechi-shadow-xs"],
      [variant.contained]: tokens["--osechi-shadow-xs"],
    },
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
    transitionTimingFunction: "cubic-bezier(0.32, 0.72, 0, 1)",
    width: "var(--active-tab-width)",
    zIndex: 0,
    "::after": {
      borderColor: tabsColors.line,
      borderRadius: tabsLengths.insetLine,
      borderStyle: "solid",
      borderWidth: `calc(${tabsLengths.insetLine} / 2)`,
      content: { default: null, [variant.inset]: '""' },
      insetBlock: {
        default: "auto",
        [`${variant.inset}${lineAt["block-start"]}`]: "0 auto",
        [`${variant.inset}${lineAt["block-end"]}`]: "auto 0",
        [`${variant.inset}${lineAt["inline-start"]}`]: tokens["--osechi-spacing-xs"],
        [`${variant.inset}${lineAt["inline-end"]}`]: tokens["--osechi-spacing-xs"],
      },
      insetInline: {
        default: "auto",
        [`${variant.inset}${lineAt["block-start"]}`]: tokens["--osechi-spacing-md"],
        [`${variant.inset}${lineAt["block-end"]}`]: tokens["--osechi-spacing-md"],
        [`${variant.inset}${lineAt["inline-start"]}`]: "0 auto",
        [`${variant.inset}${lineAt["inline-end"]}`]: "auto 0",
      },
      pointerEvents: "none",
      position: "absolute",
    },
  },
});

export type TabsIndicatorProps = ElementProps<"span", typeof styles>;

const defaults = defaultsOf<TabsIndicatorProps>("TabsIndicator")({});

export function TabsIndicator(rawProps: TabsIndicatorProps) {
  const props = withDefaults(defaults, rawProps);
  const tabs = useTabs("Tabs.Indicator");
  const drawnBy = useContext(TabsMarkSource);
  tabs.behaviour.use(tabsIndicator);
  onSettled(() => tabs.drawMark({ drawnBy }));
  const { root } = tabs.behaviour.bind(
    createParts("TabsIndicator", styles, props, {
      keep: ["children"],
      color: { filled: { color: "--tabs-color" }, color: () => tabs.selectedTab()?.color },
      mod: () => [
        lookAttributes(tabs.look()),
        { "self-marked": tabs.selectedTab()?.ownVariant === true },
      ],
      carried: tabs.carried({}),
    }),
    { root: { slot: "indicator", measures: tabMeasures } },
  );
  return (
    <Show when={drawnBy === "list" || !tabs.markDrawnBy("list")}>
      <span {...root}>{props.children}</span>
    </Show>
  );
}

TabsIndicator.extend = extend<TabsIndicatorProps>;
TabsIndicator.withProps = withProps(TabsIndicator);
