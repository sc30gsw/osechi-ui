import { createUncontrolled } from "@osechi/primitives";
import { createSignal, createUniqueId, untrack } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import type { OsechiColor } from "#/src/colors.ts";
import { changeDetailsOf, createBehaviour, namedBy, tabs } from "#/src/headless.ts";
import {
  carrierOf,
  type ControlledProps,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import type { VariableProp } from "#/src/style-props.ts";
import type { TabsChangeDetails } from "#/src/tabs-change.ts";
import { stepOverDisabled } from "#/src/step-over-disabled.ts";
import { reachesTheApp, requestOfAKeyThatStays } from "#/src/tabs-request.ts";
import type { KeepMountedMode } from "#/src/keep-mounted.ts";
import {
  lookAttributes,
  type TabsCarriedPart,
  TabsContext,
  type TabsOrientation,
  type TabsPlacement,
  type TabsVariant,
} from "#/src/tabs-context.ts";
import { TabsIndicator } from "#/src/TabsIndicator.tsx";
import { TabsList } from "#/src/TabsList.tsx";
import { TabsPanel } from "#/src/TabsPanel.tsx";
import { TabsTab } from "#/src/TabsTab.tsx";
import { tabsVariables } from "#/src/Tabs.variables.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const tab = '[role="tab"]';

const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: {
      default: "column",
      '[data-orientation="vertical"]': {
        default: "row",
        '[data-placement="right"]': "row-reverse",
      },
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
    /** Selects a tab when the arrow keys, Home or End move focus to it or leave focus on it; otherwise Enter or Space selects it. */
    activateTabWithKeyboard?: boolean;
    /** A press on the selected tab, or a request for no tab, deselects it. With `activateTabWithKeyboard`, so does an arrow key that has no other tab to move to. */
    allowTabDeactivation?: boolean;
    keepMounted?: boolean;
    /** How a kept panel that is not selected is hidden: `activity` by its `hidden` attribute, `display-none` also by `display: none` in its style. */
    keepMountedMode?: KeepMountedMode;
    variant?: TabsVariant;
    /** The side of its panels a vertical list sits on. */
    placement?: TabsPlacement;
    /** A horizontal list draws its line and its selected tab's edge above the tabs. */
    inverted?: boolean;
    /** The selected tab's line, or its pill. */
    color?: OsechiColor;
    /** The theme's `autoContrast` unless given. On, the text of a selected pill in `color` is the one that meets its contrast; `false` makes it the theme's white. */
    autoContrast?: boolean;
    radius?: VariableProp<typeof tabsVariables, "tabs-radius">;
  },
  TabsCarriedPart
>;

const defaults = defaultsOf<TabsProps>(tabsVariables)({
  loop: true,
  activateTabWithKeyboard: true,
  allowTabDeactivation: false,
  keepMounted: true,
  keepMountedMode: "activity",
  variant: "default",
  placement: "left",
  inverted: false,
});

export function Tabs(rawProps: TabsProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const [value, setValue] = createUncontrolled<string | null>({
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    finalValue: null,
  });
  let requests = 0;
  const [indicators, setIndicators] = createSignal(0);
  const [selfMarkedTabs, setSelfMarkedTabs] = createSignal<readonly (() => boolean)[]>([]);
  const loop = () => props.loop;
  const activateTabWithKeyboard = () => props.activateTabWithKeyboard;
  const look = () => ({
    variant: props.variant,
    orientation: props.orientation,
    placement: props.placement,
    inverted: props.inverted,
  });
  const givenId = () => (typeof props.id === "string" ? props.id : undefined);
  const firstId = untrack(givenId);
  const idAfterTheFirst = firstId === undefined ? undefined : `tabs-${createUniqueId()}`;
  const behaviour = createBehaviour(namedBy(tabs, firstId), () => ({
    value: value(),
    onValueChange: (selected, sdk) => {
      if (!reachesTheApp(selected, props.allowTabDeactivation)) {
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
    activate: (reached: string, event, focusStays) => {
      if (!activateTabWithKeyboard()) return;
      const { getValue, setValue } = behaviour.api;
      const request = focusStays
        ? requestOfAKeyThatStays(reached, getValue(), event.key, props.allowTabDeactivation)
        : reached;
      setValue(request, { reason: "list-navigation", event });
    },
  });
  const { root } = behaviour.bind(
    createParts(tabsVariables, styles, props, {
      variables: { "tabs-radius": "radius" },
      color: { filled: { color: "--tabs-color", text: "--tabs-text-color" } },
      mod: () => lookAttributes(look()),
      keep: [
        "value",
        "defaultValue",
        "onChange",
        "orientation",
        "loop",
        "activateTabWithKeyboard",
        "allowTabDeactivation",
        "keepMounted",
        "keepMountedMode",
        "placement",
        "inverted",
        "variant",
        "color",
        "autoContrast",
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
          baseId: () => givenId() ?? idAfterTheFirst,
          steps,
          allowTabDeactivation: () => props.allowTabDeactivation,
          keepMounted: () => props.keepMounted,
          keepMountedMode: () => props.keepMountedMode,
          look,
          autoContrast: () => props.autoContrast,
          carried: carrierOf("Tabs", props, theme, { passesUnstyled: true }),
          indicated: () => indicators() > 0,
          indicate: () => {
            setIndicators((count) => count + 1);
            return () => setIndicators((count) => count - 1);
          },
          selectedTabDrawsOwnMark: () => selfMarkedTabs().some((selfMarked) => selfMarked()),
          registerSelfMarkedTab: (selfMarked) => {
            setSelfMarkedTabs((tabs) => [...tabs, selfMarked]);
            return () => setSelfMarkedTabs((tabs) => tabs.filter((tab) => tab !== selfMarked));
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
