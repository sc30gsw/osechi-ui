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
import { useTabs } from "#/src/tabs-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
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
