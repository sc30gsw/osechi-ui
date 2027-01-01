import { createSignal } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { createShownValue, landUserPress } from "#/src/shown-value.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { changeDetailsOf, createBehaviour, tabs } from "#/src/headless.ts";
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
import type { TabsChangeDetails, TabsChangeReason } from "#/src/tabs-change.ts";
import { stepOverDisabled } from "#/src/step-over-disabled.ts";
import { followLink, isLink, leavesTheWindow } from "#/src/tab-link.ts";
import { reachesTheApp, requestOfAKeyThatStays } from "#/src/tabs-request.ts";
import type { KeepMountedMode } from "#/src/keep-mounted.ts";
import {
  lookAttributes,
  type TabsCarriedPart,
  TabsContext,
  type TabsMark,
  type TabsOrientation,
  type TabsPlacement,
  type TabsSelectedTab,
  type TabsVariant,
} from "#/src/tabs-context.ts";
import { TabsIndicator } from "#/src/TabsIndicator.tsx";
import { TabsList } from "#/src/TabsList.tsx";
import { TabsPanel } from "#/src/TabsPanel.tsx";
import { TabsTab } from "#/src/TabsTab.tsx";
import { tabsRadius } from "#/src/tabs-shape.stylex.ts";
import { tabsVariables } from "#/src/Tabs.variables.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const tab = '[role="tab"]';

const firstTabJoinsThePanel =
  ':has(> [role="tablist"][data-open]:is(:not([data-justify]), [data-justify="flex-start"], [data-justify="start"], [data-justify="space-between"], [data-grow], [data-orientation="vertical"]) > :nth-child(1 of [role="tab"])[data-selected][data-open])';
const lastTabJoinsThePanel =
  ':has(> [role="tablist"][data-open]:is([data-justify="flex-end"], [data-justify="end"], [data-justify="space-between"], [data-grow], [data-orientation="vertical"]) > :nth-last-child(1 of [role="tab"])[data-selected][data-open])';

const styles = stylex.create({
  root: {
    "--tabs-first-corner": { default: tabsRadius.card, [firstTabJoinsThePanel]: "0" },
    "--tabs-last-corner": { default: tabsRadius.card, [lastTabJoinsThePanel]: "0" },
    display: "flex",
    flexDirection: {
      default: "column",
      '[data-orientation="vertical"]': {
        default: "row",
        '[data-placement="right"]': "row-reverse",
      },
    },
    gap: { default: tokens["--osechi-spacing-md"], '[data-variant="enclosed"]': 0 },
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
    /** For a horizontal list below its panels. `default`, `inset` and `outline` draw their lines above the tabs, and `enclosed` opens the selected tab upwards. */
    inverted?: boolean;
    /** The selected tab's line, or its pill. Does nothing for `outline`, `contained` and `enclosed`. */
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

function createMembers<Member>() {
  const [members, setMembers] = createSignal<readonly Member[]>([]);
  const join = (member: Member) => {
    setMembers((all) => [...all, member]);
    return () => setMembers((all) => all.filter((each) => each !== member));
  };
  return [members, join] as const;
}

type KeyReason = Extract<TabsChangeReason, "list-navigation" | "item-press">;

const rootVariables = rootVariablesOf(tabsVariables, defaults, {
  variables: { "tabs-radius": "radius" },
  color: { filled: { color: "--tabs-color", text: "--tabs-text-color" } },
});

export function Tabs(rawProps: TabsProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const [value, setValue] = createShownValue<string | null>({
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    finalValue: null,
  });
  let requests = 0;
  let keyReason: KeyReason | undefined;
  const followByKey = (tab: HTMLElement, reason: KeyReason) => {
    keyReason = reason;
    try {
      followLink(tab);
    } finally {
      keyReason = undefined;
    }
  };
  const [marks, drawMark] = createMembers<TabsMark>();
  const [tabMembers, registerTab] = createMembers<() => TabsSelectedTab | undefined>();
  const loop = () => props.loop;
  const activateTabWithKeyboard = () => props.activateTabWithKeyboard;
  const look = () => ({
    variant: props.variant,
    orientation: props.orientation,
    placement: props.placement,
    inverted: props.inverted,
  });
  const behaviour = createBehaviour(tabs, () => ({
    value: value(),
    onValueChange: (selected, sdk) => {
      if (!reachesTheApp(selected, props.allowTabDeactivation)) {
        sdk.cancel();
        return;
      }
      const request = ++requests;
      const asked = changeDetailsOf(sdk);
      const details = keyReason
        ? { ...asked, reason: keyReason, source: "keyboard" as const }
        : asked;
      props.onChange?.(selected, details);
      if (props.value === undefined) landUserPress();
      if (!sdk.canceled && request === requests) setValue(selected);
    },
    orientation: props.orientation,
    activation: activateTabWithKeyboard() ? ("automatic" as const) : ("manual" as const),
    loop: loop(),
  }));
  const steps = stepOverDisabled({
    items: tab,
    loop,
    claims: (items) =>
      items.some((item) => isLink(item) || item.closest("[inert]") !== null)
        ? "everyMove"
        : "exceptPlainMoves",
    activate: (reached: string, event, focusStays, item) => {
      if (!activateTabWithKeyboard()) return;
      const { getValue, setValue } = behaviour.api;
      const request = focusStays
        ? requestOfAKeyThatStays(reached, getValue(), event.key, props.allowTabDeactivation)
        : reached;
      const follows = request !== null && !(focusStays && request === getValue()) && isLink(item);
      if (!follows) {
        setValue(request, { reason: "list-navigation", event });
        return;
      }
      if (!leavesTheWindow(item)) followByKey(item, "list-navigation");
    },
  });
  const { root } = behaviour.bind(
    createParts(tabsVariables, styles, props, {
      ...rootVariables,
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
          baseId: () => (typeof props.id === "string" ? props.id : undefined),
          steps,
          pressedByAStep: () => keyReason === "list-navigation",
          pressByKey: (tab) => followByKey(tab, "item-press"),
          allowTabDeactivation: () => props.allowTabDeactivation,
          keepMounted: () => props.keepMounted,
          keepMountedMode: () => props.keepMountedMode,
          look,
          autoContrast: () => props.autoContrast,
          carried: carrierOf("Tabs", props, theme, { passesUnstyled: true }),
          unstyled: () => props.unstyled,
          indicated: () => marks().length > 0,
          markDrawnBy: (source) => marks().some(({ drawnBy }) => drawnBy === source),
          drawMark,
          selectedTab: () =>
            tabMembers()
              .map((selectedTab) => selectedTab())
              .find((selected) => selected !== undefined),
          registerTab,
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

Tabs.varsResolver = varsResolverOf(tabsVariables, defaults, rootVariables);
Tabs.extend = extend<TabsProps>;
Tabs.withProps = withProps(Tabs);
