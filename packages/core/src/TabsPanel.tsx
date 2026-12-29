import * as stylex from "@stylexjs/stylex";
import { Show } from "solid-js";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { notBlank, partId } from "#/src/headless.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { openSide, type TabsOpenSelectors, useTabs } from "#/src/tabs-context.ts";
import { tabsLengths, tabsRadius } from "#/src/tabs-shape.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const joinsItsTab = "[data-open]";
const openAt = {
  "block-start": '[data-open="block-start"]',
  "block-end": '[data-open="block-end"]',
  "inline-start": '[data-open="inline-start"]',
  "inline-end": '[data-open="inline-end"]',
} as const satisfies TabsOpenSelectors;

const styles = stylex.create({
  root: {
    backgroundColor: { default: "transparent", [joinsItsTab]: tokens["--osechi-color-surface"] },
    borderColor: { default: null, [joinsItsTab]: tokens["--osechi-color-border"] },
    borderRadius: { default: null, [joinsItsTab]: tabsRadius.card },
    borderStartStartRadius: {
      default: null,
      [openAt["block-end"]]: tabsRadius.firstCorner,
      [openAt["inline-end"]]: tabsRadius.firstCorner,
    },
    borderStartEndRadius: {
      default: null,
      [openAt["block-end"]]: tabsRadius.lastCorner,
      [openAt["inline-start"]]: tabsRadius.firstCorner,
    },
    borderEndStartRadius: {
      default: null,
      [openAt["block-start"]]: tabsRadius.firstCorner,
      [openAt["inline-end"]]: tabsRadius.lastCorner,
    },
    borderEndEndRadius: {
      default: null,
      [openAt["block-start"]]: tabsRadius.lastCorner,
      [openAt["inline-start"]]: tabsRadius.lastCorner,
    },
    borderStyle: { default: null, [joinsItsTab]: "solid" },
    borderWidth: { default: null, [joinsItsTab]: tabsLengths.edge },
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    flexGrow: {
      default: 0,
      '[data-orientation="vertical"]': 1,
    },
    fontSize: tokens["--osechi-font-size-md"],
    lineHeight: tokens["--osechi-line-height-md"],
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    padding: { default: null, [joinsItsTab]: tokens["--osechi-spacing-md"] },
  },
});

export type TabsPanelProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Pairs the tab with its panel. A blank one throws. */
    value: string;
    /** `true` keeps this panel's content mounted even when the `Tabs` do not keep panels; `false` leaves it to the `Tabs`. */
    keepMounted?: boolean;
  }
>;

const defaults = defaultsOf<TabsPanelProps>("TabsPanel")({});

export function TabsPanel(rawProps: TabsPanelProps) {
  const props = withDefaults(defaults, rawProps);
  const tabs = useTabs("Tabs.Panel");
  const value = () => notBlank("Tabs.Panel", props.value);
  const isShown = () => tabs.behaviour.present("panel", () => ({ value: value() }));
  const { root } = tabs.behaviour.bind(
    createParts("TabsPanel", styles, props, {
      keep: ["value", "keepMounted", "children"],
      own: {
        get id() {
          return partId(tabs.baseId(), "panel", value());
        },
      },
      mod: () => ({ open: openSide(tabs.look()) }),
      carried: tabs.carried({ root: "panel" }),
      hiddenByStyle: () => tabs.keepMountedMode() === "display-none" && !isShown(),
    }),
    { root: { slot: "panel", props: () => ({ value: value(), keepMounted: true }) } },
  );
  return (
    <div {...root}>
      <Show when={props.keepMounted || tabs.keepMounted() || isShown()}>{props.children}</Show>
    </div>
  );
}

TabsPanel.extend = extend<TabsPanelProps>;
TabsPanel.withProps = withProps(TabsPanel);
