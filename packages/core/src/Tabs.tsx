import { createUncontrolled } from "@osechi/primitives";
import { createSignal } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { changeDetailsOf, createBehaviour, tabs } from "#/src/headless.ts";
import {
  type ControlledProps,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import type { TabsChangeDetails } from "#/src/tabs-change.ts";
import { stepOverDisabled } from "#/src/step-over-disabled.ts";
import { TabsContext, type TabsOrientation } from "#/src/tabs-context.ts";
import { TabsIndicator } from "#/src/TabsIndicator.tsx";
import { TabsList } from "#/src/TabsList.tsx";
import { TabsPanel } from "#/src/TabsPanel.tsx";
import { TabsTab } from "#/src/TabsTab.tsx";
import { tokens } from "#/src/tokens.stylex.ts";

const tab = '[role="tab"]';

const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: {
      default: "column",
      '[data-orientation="vertical"]': "row",
    },
    gap: tokens["--osechi-spacing-md"],
  },
});

export type TabsProps = ElementProps<
  "div",
  typeof styles,
  ControlledProps<string | null, [details: TabsChangeDetails]> & {
    orientation?: TabsOrientation;
    loop?: boolean;
    /** Selects a tab when the arrow keys, Home or End move focus to it; otherwise Enter or Space selects it. */
    activateTabWithKeyboard?: boolean;
    /** A press on the selected tab, or a request for no tab, deselects it. */
    allowTabDeactivation?: boolean;
    keepMounted?: boolean;
  }
>;

const defaults = defaultsOf<TabsProps>("Tabs")({
  loop: true,
  activateTabWithKeyboard: true,
  allowTabDeactivation: false,
  keepMounted: true,
});

export function Tabs(rawProps: TabsProps) {
  const props = withDefaults(defaults, rawProps);
  const [value, setValue] = createUncontrolled<string | null>({
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    finalValue: null,
  });
  let requests = 0;
  const [indicators, setIndicators] = createSignal(0);
  const loop = () => props.loop;
  const activateTabWithKeyboard = () => props.activateTabWithKeyboard;
  const behaviour = createBehaviour(tabs, () => ({
    value: value(),
    onValueChange: (selected, sdk) => {
      if (selected === null && !props.allowTabDeactivation) {
        sdk.cancel();
        return;
      }
      const request = ++requests;
      props.onChange?.(selected, changeDetailsOf(sdk));
      if (!sdk.canceled && request === requests) setValue(selected);
    },
    orientation: props.orientation,
    activation: activateTabWithKeyboard() ? ("automatic" as const) : ("manual" as const),
    loop: loop(),
  }));
  const steps = stepOverDisabled({
    items: tab,
    loop,
    activate: (selected: string, event) => {
      if (activateTabWithKeyboard()) {
        behaviour.api.setValue(selected, { reason: "list-navigation", event });
      }
    },
  });
  const { root } = behaviour.bind(
    createParts("Tabs", styles, props, {
      keep: [
        "value",
        "defaultValue",
        "onChange",
        "orientation",
        "loop",
        "activateTabWithKeyboard",
        "allowTabDeactivation",
        "keepMounted",
        "children",
      ],
    }),
    { root: { slot: "root" } },
  );
  return (
    <div {...root}>
      <TabsContext
        value={{
          behaviour,
          selected: value,
          baseId: () => (typeof props.id === "string" ? props.id : undefined),
          steps,
          allowTabDeactivation: () => props.allowTabDeactivation,
          keepMounted: () => props.keepMounted,
          indicated: () => indicators() > 0,
          indicate: () => {
            setIndicators((count) => count + 1);
            return () => setIndicators((count) => count - 1);
          },
        }}
      >
        {props.children}
      </TabsContext>
    </div>
  );
}

Tabs.Indicator = TabsIndicator;
Tabs.List = TabsList;
Tabs.Tab = TabsTab;
Tabs.Panel = TabsPanel;

Tabs.extend = extend<TabsProps>;
Tabs.withProps = withProps(Tabs);
