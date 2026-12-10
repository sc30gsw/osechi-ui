import { createUncontrolled } from "@osechi/primitives";
import { createSignal } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import type { OsechiColor } from "#/src/colors.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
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
import type { VariableProp } from "#/src/style-props.ts";
import type { TabsChangeDetails } from "#/src/tabs-change.ts";
import { stepOverDisabled } from "#/src/step-over-disabled.ts";
import {
  type KeepMountedMode,
  lookAttributes,
  TabsContext,
  type TabsOrientation,
  type TabsPlacement,
  type TabsVariant,
} from "#/src/tabs-context.ts";
import { TabsIndicator } from "#/src/TabsIndicator.tsx";
import { tabsShape } from "#/src/tabs-shape.stylex.ts";
import { TabsList } from "#/src/TabsList.tsx";
import { TabsPanel } from "#/src/TabsPanel.tsx";
import { TabsTab } from "#/src/TabsTab.tsx";
import { tabsVariables } from "#/src/Tabs.variables.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const tab = '[role="tab"]';

const styles = stylex.create({
  root: {
    [tabsShape.radius]: {
      default: `var(--tabs-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-lg"]}))`,
      '[data-variant="pills"]': `var(--tabs-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]}))`,
    },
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

type TabsCarriedPart = "list" | "tab" | "tabSection" | "tabLabel" | "panel";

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
    /** How a kept panel that is not selected is hidden: `activity` by its `hidden` attribute, `display-none` also by `display: none` in its style. */
    keepMountedMode?: KeepMountedMode;
    variant?: TabsVariant;
    /** The side of its panels a vertical list sits on. */
    placement?: TabsPlacement;
    /** A horizontal list draws its line and its selected tab's edge above the tabs. */
    inverted?: boolean;
    /** The selected tab's line, or its pill. */
    color?: OsechiColor;
    /** On unless `false`: the text of a selected pill in `color` is the one that meets its contrast; `false` makes it white. */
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
  const loop = () => props.loop;
  const activateTabWithKeyboard = () => props.activateTabWithKeyboard;
  const look = () =>
    lookAttributes({
      variant: props.variant,
      orientation: props.orientation,
      placement: props.placement,
      inverted: props.inverted,
    });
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
    createParts(tabsVariables, styles, props, {
      variables: { "tabs-radius": "radius" },
      color: { filled: { color: "--tabs-color", text: "--tabs-text-color" } },
      mod: look,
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
          baseId: () => (typeof props.id === "string" ? props.id : undefined),
          steps,
          allowTabDeactivation: () => props.allowTabDeactivation,
          keepMounted: () => props.keepMounted,
          keepMountedMode: () => props.keepMountedMode,
          look,
          autoContrast: () => props.autoContrast,
          carried: (parts) => ({ component: "Tabs", from: props, parts, theme }),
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
