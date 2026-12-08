import * as stylex from "@stylexjs/stylex";
import { Show } from "solid-js";
import { partId } from "#/src/headless.ts";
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
    fontSize: tokens["--osechi-font-size-md"],
    lineHeight: tokens["--osechi-line-height-md"],
  },
});

export type TabsPanelProps = ElementProps<
  "div",
  typeof styles,
  {
    value: string;
    /** `true` keeps this panel's content mounted even when the `Tabs` do not keep panels; `false` leaves it to the `Tabs`. */
    keepMounted?: boolean;
  }
>;

const defaults = defaultsOf<TabsPanelProps>("TabsPanel")({});

export function TabsPanel(rawProps: TabsPanelProps) {
  const props = withDefaults(defaults, rawProps);
  const tabs = useTabs("Tabs.Panel");
  const { root } = tabs.behaviour.bind(
    createParts("TabsPanel", styles, props, {
      keep: ["value", "keepMounted", "children"],
      own: {
        get id() {
          return partId(tabs.baseId(), "panel", props.value);
        },
      },
    }),
    { root: { slot: "panel", props: () => ({ value: props.value, keepMounted: true }) } },
  );
  const isShown = () => tabs.behaviour.present("panel", () => ({ value: props.value }));
  return (
    <div {...root}>
      <Show when={props.keepMounted || tabs.keepMounted() || isShown()}>{props.children}</Show>
    </div>
  );
}

TabsPanel.extend = extend<TabsPanelProps>;
TabsPanel.withProps = withProps(TabsPanel);
